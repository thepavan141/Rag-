import json
import uuid
from collections import Counter
from pathlib import Path

from backend.config import (
    CONVERSATIONS_FILE,
    EMBEDDING_MODEL,
    LLM_MODEL,
    VECTOR_INDEX_DIR,
)
from backend.ingestion.embedder import EmbeddingGenerator
from backend.retrieval.vector_store import LocalVectorStore
from backend.retrieval.retriever import Retriever
from backend.llm.llm_client import GeminiLLMClient
from backend.llm.rag_pipeline import ResearchPilotRAG


class AppState:
    """
    Holds shared RAG components and manages conversation persistence.
    """

    def __init__(self) -> None:
        self.embedder = EmbeddingGenerator(model_name=EMBEDDING_MODEL)
        self.vector_store = self._load_or_create_store()
        self.retriever = Retriever(vector_store=self.vector_store, embedder=self.embedder)
        self.llm_client = GeminiLLMClient(model_name=LLM_MODEL)
        self.rag = ResearchPilotRAG(retriever=self.retriever, llm_client=self.llm_client)
        self.conversations: dict[str, dict] = self._load_conversations()

    def _load_or_create_store(self) -> LocalVectorStore:
        vec_file = VECTOR_INDEX_DIR / "vectors.npy"
        meta_file = VECTOR_INDEX_DIR / "metadata.json"
        if vec_file.exists() and meta_file.exists():
            return LocalVectorStore.load(str(VECTOR_INDEX_DIR))
        return LocalVectorStore(dimension=768)

    def _load_conversations(self) -> dict[str, dict]:
        if CONVERSATIONS_FILE.exists():
            with open(CONVERSATIONS_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        return {}

    def save_conversations(self) -> None:
        CONVERSATIONS_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(CONVERSATIONS_FILE, "w", encoding="utf-8") as f:
            json.dump(self.conversations, f, ensure_ascii=False, indent=2)

    def list_documents(self) -> list[dict]:
        counts = Counter(chunk["file_name"] for chunk in self.vector_store.metadata)
        return [
            {"file_name": name, "chunk_count": count}
            for name, count in sorted(counts.items())
        ]

    def get_or_create_conversation(self, conversation_id: str | None, first_question: str) -> str:
        if conversation_id and conversation_id in self.conversations:
            return conversation_id

        new_id = conversation_id or str(uuid.uuid4())
        title = first_question[:50] + ("..." if len(first_question) > 50 else "")
        self.conversations[new_id] = {
            "conversation_id": new_id,
            "title": title,
            "messages": [],
        }
        return new_id


app_state = AppState()