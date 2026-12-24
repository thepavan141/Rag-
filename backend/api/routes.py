import shutil
from pathlib import Path
from fastapi import APIRouter, File, HTTPException, UploadFile

from backend.config import CHUNK_OVERLAP, CHUNK_SIZE, UPLOAD_DIR, VECTOR_INDEX_DIR
from backend.ingestion.pipeline import process_pdf
from backend.api.schemas import (
    ChatRequest,
    ChatResponse,
    ConversationDetail,
    ConversationSummary,
    DocumentInfo,
    UploadResponse,
)
from backend.api.state import app_state

router = APIRouter(prefix="/api", tags=["ResearchPilot API"])


@router.post("/documents/upload", response_model=UploadResponse, status_code=201)
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf files are supported.")

    safe_name = Path(file.filename).name
    dest_path = UPLOAD_DIR / safe_name

    # Remove old chunks if re-uploading a file with the same name
    app_state.vector_store.delete_by_file_name(safe_name)

    try:
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        chunks, embeddings = process_pdf(
            pdf_path=str(dest_path),
            chunk_size=CHUNK_SIZE,
            chunk_overlap=CHUNK_OVERLAP,
            embedder=app_state.embedder,
        )
        if not chunks:
            raise HTTPException(status_code=400, detail="No readable text found in PDF.")

        app_state.vector_store.add_embeddings(chunks, embeddings)
        app_state.vector_store.save(str(VECTOR_INDEX_DIR))

        return UploadResponse(
            message="PDF processed and indexed successfully.",
            file_name=safe_name,
            chunks_added=len(chunks),
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process PDF: {e}")


@router.get("/documents", response_model=list[DocumentInfo])
def list_documents():
    return app_state.list_documents()


@router.delete("/documents/{file_name}")
def delete_document(file_name: str):
    removed = app_state.vector_store.delete_by_file_name(file_name)
    pdf_path = UPLOAD_DIR / Path(file_name).name

    if pdf_path.exists():
        pdf_path.unlink()

    if removed == 0 and not pdf_path.exists():
        raise HTTPException(status_code=404, detail=f"Document '{file_name}' not found.")

    app_state.vector_store.save(str(VECTOR_INDEX_DIR))
    return {"message": f"Deleted '{file_name}' ({removed} chunks removed)."}


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    conv_id = app_state.get_or_create_conversation(
        request.conversation_id, request.question
    )
    history = app_state.conversations[conv_id]["messages"]

    result = app_state.rag.ask(
        question=request.question,
        chat_history=history,
        top_k=request.top_k,
        file_name=request.file_name,
    )

    history.append({
        "question": request.question,
        "answer": result["answer"],
        "sources": result["sources"],
    })
    app_state.save_conversations()

    return ChatResponse(
        conversation_id=conv_id,
        answer=result["answer"],
        sources=result["sources"],
    )


@router.get("/conversations", response_model=list[ConversationSummary])
def list_conversations():
    return [
        ConversationSummary(
            conversation_id=conv["conversation_id"],
            title=conv["title"],
            message_count=len(conv["messages"]),
        )
        for conv in app_state.conversations.values()
    ]


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
def get_conversation(conversation_id: str):
    conv = app_state.conversations.get(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conv


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str):
    if conversation_id not in app_state.conversations:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    del app_state.conversations[conversation_id]
    app_state.save_conversations()
    return {"message": "Conversation deleted."}