import re
from backend.ingestion.embedder import EmbeddingGenerator
from backend.retrieval.vector_store import LocalVectorStore


class Retriever:
    """
    Retrieves relevant document chunks for a user query using
    semantic search with optional lightweight keyword hybrid scoring.
    """

    def __init__(
        self,
        vector_store: LocalVectorStore,
        embedder: EmbeddingGenerator,
    ) -> None:
        self.vector_store = vector_store
        self.embedder = embedder

    @staticmethod
    def _keyword_overlap_score(query: str, text: str) -> float:
        query_words = set(re.findall(r"\w+", query.lower()))
        if not query_words:
            return 0.0
        text_words = set(re.findall(r"\w+", text.lower()))
        return len(query_words & text_words) / len(query_words)

    def retrieve(
        self,
        query: str,
        top_k: int = 5,
        file_name: str | None = None,
        hybrid: bool = True,
        user_id: str | None = None,
    ) -> list[dict]:
        """
        Embeds the query as RETRIEVAL_QUERY and returns top_k ranked chunks.
        """
        if not query.strip():
            return []

        query_vec = self.embedder.embed_texts([query], task_type="RETRIEVAL_QUERY")

        # Fetch extra candidates when hybrid re-scoring is enabled
        candidate_k = top_k * 3 if hybrid else top_k
        candidates = self.vector_store.search(
            query_embedding=query_vec,
            top_k=candidate_k,
            file_name=file_name,
            user_id=user_id,
        )

        if hybrid:
            for item in candidates:
                kw_score = self._keyword_overlap_score(query, item["text"])
                item["semantic_score"] = item["score"]
                item["hybrid_score"] = round(item["score"] + 0.15 * kw_score, 4)

            candidates.sort(key=lambda x: x["hybrid_score"], reverse=True)

        return candidates[:top_k]