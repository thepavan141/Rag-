import json
import shutil
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from backend.config import CHUNK_OVERLAP, CHUNK_SIZE, UPLOAD_DIR, VECTOR_INDEX_DIR
from backend.ingestion.pipeline import process_pdf
from backend.llm.prompts import SYSTEM_INSTRUCTION, build_rag_prompt
from backend.database.supabase_client import get_current_user, get_supabase_client
from backend.api.schemas import (
    ChatRequest,
    ChatResponse,
    ConversationDetail,
    ConversationSummary,
    DocumentInfo,
    UploadResponse,
)
from backend.api.state import app_state

router = APIRouter(prefix="/api", tags=["Grampus API"])


GREETINGS = {
    "hi",
    "hi grampus",
    "hello",
    "hello grampus",
    "hey",
    "hii",
    "hola",
    "thanks",
    "thank you",
    "who are you",
    "good morning",
    "good afternoon",
    "good evening",
}


def _is_greeting(text: str) -> bool:
    cleaned = text.strip().lower().rstrip("!?.,")
    return cleaned in GREETINGS


def _expand_followup_query(question: str, chat_history: list[dict] | None) -> str:
    """
    If a short follow-up uses pronouns like 'it' or 'this', combine with the previous
    user question so retrieval stays anchored to the right topic.
    """
    if not chat_history:
        return question
    words = question.strip().lower().split()
    if len(words) <= 5 and any(p in words for p in ("it", "this", "that", "more", "details")):
        return f"{chat_history[-1]['question']} - {question}"
    return question


def _dedupe_sources(chunks: list[dict]) -> list[dict]:
    seen = set()
    sources: list[dict] = []
    for chunk in chunks:
        key = (chunk["file_name"], chunk["page_number"])
        if key not in seen:
            seen.add(key)
            sources.append({
                "file_name": chunk["file_name"],
                "page_number": chunk["page_number"],
                "score": round(chunk.get("hybrid_score", chunk["score"]), 4),
            })
    return sources


@router.post("/documents/upload", response_model=UploadResponse, status_code=201)
async def upload_pdf(
    file: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf files are supported.")

    user_id = user["user_id"]
    safe_name = Path(file.filename).name
    user_upload_dir = UPLOAD_DIR / user_id
    user_upload_dir.mkdir(parents=True, exist_ok=True)
    dest_path = user_upload_dir / safe_name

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
            if dest_path.exists():
                dest_path.unlink()
            raise HTTPException(status_code=400, detail="No readable text found in PDF.")

        for chunk in chunks:
            chunk["user_id"] = user_id

        # Replace existing vectors for this file only after processing succeeds
        app_state.vector_store.delete_by_file_name(safe_name, user_id=user_id)
        app_state.vector_store.add_embeddings(chunks, embeddings)
        app_state.vector_store.save(str(VECTOR_INDEX_DIR))

        sb = get_supabase_client(user["token"])
        sb.table("documents").upsert(
            {
                "user_id": user_id,
                "file_name": safe_name,
                "chunk_count": len(chunks),
            },
            on_conflict="user_id,file_name",
        ).execute()

        return UploadResponse(
            message="PDF processed and indexed successfully.",
            file_name=safe_name,
            chunks_added=len(chunks),
        )
    except HTTPException:
        raise
    except Exception as e:
        if dest_path.exists():
            dest_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Failed to process PDF: {e}")


@router.get("/documents", response_model=list[DocumentInfo])
def list_documents(user: dict = Depends(get_current_user)):
    sb = get_supabase_client(user["token"])
    res = (
        sb.table("documents")
        .select("file_name, chunk_count")
        .order("created_at", desc=True)
        .execute()
    )
    return res.data or []


@router.delete("/documents/{file_name}")
def delete_document(file_name: str, user: dict = Depends(get_current_user)):
    user_id = user["user_id"]
    safe_name = Path(file_name).name

    removed = app_state.vector_store.delete_by_file_name(safe_name, user_id=user_id)
    pdf_path = UPLOAD_DIR / user_id / safe_name
    if pdf_path.exists():
        pdf_path.unlink()

    sb = get_supabase_client(user["token"])
    sb.table("documents").delete().eq("user_id", user_id).eq("file_name", safe_name).execute()

    app_state.vector_store.save(str(VECTOR_INDEX_DIR))
    return {"message": f"Deleted '{safe_name}' ({removed} chunks removed)."}


def _get_or_create_sb_conversation(
    sb, user_id: str, conversation_id: str | None, first_question: str
) -> tuple[str, list[dict]]:
    if conversation_id:
        conv_check = sb.table("conversations").select("id").eq("id", conversation_id).execute()
        if not conv_check.data:
            raise HTTPException(status_code=404, detail="Conversation not found.")
        msg_res = (
            sb.table("messages")
            .select("question, answer, sources")
            .eq("conversation_id", conversation_id)
            .order("created_at")
            .execute()
        )
        return conversation_id, msg_res.data or []

    title = first_question[:50] + ("..." if len(first_question) > 50 else "")
    conv_res = sb.table("conversations").insert({"user_id": user_id, "title": title}).execute()
    if not conv_res.data:
        raise HTTPException(status_code=500, detail="Failed to create conversation.")
    return conv_res.data[0]["id"], []


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest, user: dict = Depends(get_current_user)):
    user_id = user["user_id"]
    sb = get_supabase_client(user["token"])
    conv_id, history = _get_or_create_sb_conversation(
        sb, user_id, request.conversation_id, request.question
    )

    result = app_state.rag.ask(
        question=request.question,
        chat_history=history,
        top_k=request.top_k,
        file_name=request.file_name,
        user_id=user_id,
    )

    sb.table("messages").insert({
        "conversation_id": conv_id,
        "user_id": user_id,
        "question": request.question,
        "answer": result["answer"],
        "sources": result["sources"],
    }).execute()

    return ChatResponse(
        conversation_id=conv_id,
        answer=result["answer"],
        sources=result["sources"],
    )


@router.post("/chat/stream")
def chat_stream(request: ChatRequest, user: dict = Depends(get_current_user)):
    user_id = user["user_id"]
    sb = get_supabase_client(user["token"])
    conv_id, history = _get_or_create_sb_conversation(
        sb, user_id, request.conversation_id, request.question
    )

    retrieval_query = _expand_followup_query(request.question, history)
    is_greeting = _is_greeting(request.question)
    retrieved = (
        []
        if is_greeting
        else app_state.retriever.retrieve(
            query=retrieval_query,
            top_k=request.top_k,
            file_name=request.file_name,
            hybrid=True,
            user_id=user_id,
        )
    )
    sources = _dedupe_sources(retrieved)
    user_chunk_count = app_state.vector_store.count_by_user(user_id)

    def event_generator():
        try:
            full_answer = ""
            if not retrieved and not is_greeting:
                if user_chunk_count == 0:
                    full_answer = (
                        "No indexed PDF chunks are currently loaded for your account. "
                        "Please upload (or re-upload) a PDF using the attach button."
                    )
                else:
                    full_answer = "I could not find this information in the uploaded documents."
                yield f"data: {json.dumps({'token': full_answer})}\n\n"
            else:
                prompt = (
                    request.question
                    if is_greeting
                    else build_rag_prompt(
                        question=request.question,
                        retrieved_chunks=retrieved,
                        chat_history=history,
                    )
                )
                for token in app_state.llm_client.generate_stream(
                    prompt=prompt,
                    system_instruction=SYSTEM_INSTRUCTION,
                    temperature=0.3 if is_greeting else 0.2,
                ):
                    full_answer += token
                    yield f"data: {json.dumps({'token': token})}\n\n"

            sb.table("messages").insert({
                "conversation_id": conv_id,
                "user_id": user_id,
                "question": request.question,
                "answer": full_answer.strip(),
                "sources": sources,
            }).execute()

            yield f"data: {json.dumps({'done': True, 'conversation_id': conv_id, 'sources': sources})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': f'Chat generation failed: {e}'})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("/conversations", response_model=list[ConversationSummary])
def list_conversations(user: dict = Depends(get_current_user)):
    sb = get_supabase_client(user["token"])
    res = sb.table("conversations").select("id, title").order("created_at", desc=True).execute()
    return [
        ConversationSummary(
            conversation_id=c["id"],
            title=c["title"],
            message_count=0,
        )
        for c in (res.data or [])
    ]


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
def get_conversation(conversation_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase_client(user["token"])
    conv_res = sb.table("conversations").select("id, title").eq("id", conversation_id).execute()
    if not conv_res.data:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    msg_res = (
        sb.table("messages")
        .select("question, answer, sources")
        .eq("conversation_id", conversation_id)
        .order("created_at")
        .execute()
    )
    return ConversationDetail(
        conversation_id=conv_res.data[0]["id"],
        title=conv_res.data[0]["title"],
        messages=msg_res.data or [],
    )


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str, user: dict = Depends(get_current_user)):
    sb = get_supabase_client(user["token"])
    sb.table("conversations").delete().eq("id", conversation_id).execute()
    return {"message": "Conversation deleted."}
