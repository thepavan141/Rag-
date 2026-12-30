import json
from pathlib import Path
import numpy as np


class LocalVectorStore:
    """
    Pure-NumPy Vector Store for exact Cosine Similarity search
    with disk persistence (vectors.npy + metadata.json) and metadata filtering.
    """

    def __init__(self, dimension: int = 768) -> None:
        self.dimension = dimension
        self.vectors: np.ndarray = np.empty((0, dimension), dtype="float32")
        self.metadata: list[dict] = []

    def add_embeddings(self, chunks: list[dict], embeddings: np.ndarray) -> None:
        """
        Adds chunk metadata and corresponding normalized embeddings to the store.
        """
        if len(chunks) != len(embeddings):
            raise ValueError("Number of chunks must match number of embeddings.")
        if len(chunks) == 0:
            return

        if embeddings.dtype != np.float32:
            embeddings = embeddings.astype("float32")

        if self.vectors.shape[0] == 0:
            self.vectors = embeddings
        else:
            self.vectors = np.vstack([self.vectors, embeddings])

        self.metadata.extend(chunks)

    def save(self, directory: str = "data/vector_index") -> None:
        """
        Saves the vectors (.npy) and metadata (.json) to disk.
        """
        save_dir = Path(directory)
        save_dir.mkdir(parents=True, exist_ok=True)

        np.save(save_dir / "vectors.npy", self.vectors)
        with open(save_dir / "metadata.json", "w", encoding="utf-8") as f:
            json.dump(self.metadata, f, ensure_ascii=False, indent=2)

        print(f"Saved Vector Store ({len(self.metadata)} vectors) to '{save_dir}'")

    @classmethod
    def load(cls, directory: str = "data/vector_index") -> "LocalVectorStore":
        """
        Loads a previously saved vector store and metadata from disk.
        """
        load_dir = Path(directory)
        vec_path = load_dir / "vectors.npy"
        meta_path = load_dir / "metadata.json"

        if not vec_path.exists() or not meta_path.exists():
            raise FileNotFoundError(f"Vector store files not found in '{load_dir}'")

        vectors = np.load(vec_path).astype("float32")
        with open(meta_path, "r", encoding="utf-8") as f:
            metadata = json.load(f)

        dim = vectors.shape[1] if vectors.ndim == 2 and vectors.shape[0] > 0 else 768
        store = cls(dimension=dim)
        store.vectors = vectors
        store.metadata = metadata
        print(f"Loaded Vector Store ({len(store.metadata)} vectors) from '{load_dir}'")
        return store

    def search(
        self,
        query_embedding: np.ndarray,
        top_k: int = 5,
        file_name: str | None = None,
        user_id: str | None = None,
    ) -> list[dict]:
        """
        Computes exact Cosine Similarity (dot product on normalized vectors)
        and returns the top_k most relevant chunks.
        """
        if len(self.metadata) == 0 or self.vectors.shape[0] == 0:
            return []

        query_vec = np.asarray(query_embedding, dtype="float32").reshape(-1)

        # Dot product on L2-normalized vectors = Cosine Similarity
        scores = self.vectors @ query_vec

        # Sort indices by highest similarity score first
        sorted_indices = np.argsort(scores)[::-1]

        results: list[dict] = []
        for idx in sorted_indices:
            chunk = self.metadata[int(idx)]
            if user_id and chunk.get("user_id") != user_id:
                continue
            if file_name and chunk.get("file_name") != file_name:
                continue

            results.append({
                **chunk,
                "score": float(scores[idx]),
            })

            if len(results) >= top_k:
                break

        return results
    def count_by_user(self, user_id: str) -> int:
        return sum(1 for chunk in self.metadata if chunk.get("user_id") == user_id)

    def get_first_chunks(
        self,
        top_k: int = 5,
        file_name: str | None = None,
        user_id: str | None = None,
    ) -> list[dict]:
        """
        Returns the earliest chunks (e.g., title/intro/abstract) for broad overview queries.
        """
        results: list[dict] = []
        for chunk in self.metadata:
            if user_id and chunk.get("user_id") != user_id:
                continue
            if file_name and chunk.get("file_name") != file_name:
                continue
            results.append({**chunk, "score": 1.0})
            if len(results) >= top_k:
                break
        return results

    def delete_by_file_name(self, file_name: str, user_id: str | None = None) -> int:
        """
        Removes all chunks and vectors belonging to a specific file_name (and optional user_id).
        Returns the number of removed chunks.
        """
        if not self.metadata:
            return 0

        keep_indices = [
            i for i, chunk in enumerate(self.metadata)
            if not (chunk.get("file_name") == file_name and (user_id is None or chunk.get("user_id") == user_id))
        ]
        removed_count = len(self.metadata) - len(keep_indices)

        if removed_count > 0:
            if keep_indices:
                self.vectors = self.vectors[keep_indices]
                self.metadata = [self.metadata[i] for i in keep_indices]
            else:
                self.vectors = np.empty((0, self.dimension), dtype="float32")
                self.metadata = []

        return removed_count