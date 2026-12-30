import re
from backend.ingestion.embedder import EmbeddingGenerator
from backend.retrieval.vector_store import LocalVectorStore

OVERVIEW_PATTERNS = (
    "explain",
    "describe",
    "description",
    "summarize",
    "summary",
    "overview",
    "about this",
    "what is this",
    "tell me about",
    "key points",
    "main points",
    "gist",
    "brief",
)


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

    @staticmethod
    def _is_overview_query(query: str) -> bool:
        q = query.strip().lower()
        if " - " in q:
            return False
        words = q.split()
        return len(words) <= 8 and any(pat in q for pat in OVERVIEW_PATTERNS)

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
        For broad overview requests ('explain it', 'give description', 'summarize'),
        includes leading document chunks so the LLM always gets the document's core context.
        """
        if not query.strip():
            return []

        if self._is_overview_query(query):
            leading = self.vector_store.get_first_chunks(
                top_k=top_k,
                file_name=file_name,
                user_id=user_id,
            )
            if leading:
                for item in leading:
                    item["semantic_score"] = item["score"]
                    item["hybrid_score"] = item["score"]
                return leading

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
