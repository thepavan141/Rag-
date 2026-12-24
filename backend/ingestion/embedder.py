from sentence_transformers import SentenceTransformer
import numpy as np


class EmbeddingGenerator:
    """
    Generates dense vector embeddings for text chunks using Sentence Transformers.
    """

    def __init__(self, model_name: str = "all-MiniLM-L6-v2") -> None:
        self.model_name = model_name
        print(f"Loading embedding model: {model_name}...")
        self.model = SentenceTransformer(model_name)

    def embed_texts(self, texts: list[str], batch_size: int = 32) -> np.ndarray:
        """
        Converts a list of strings into a 2D numpy array of normalized embeddings.
        """
        if not texts:
            return np.array([])

        embeddings = self.model.encode(
            texts,
            batch_size=batch_size,
            show_progress_bar=False,
            normalize_embeddings=True,  # Normalized vectors make cosine similarity fast
        )
        return np.array(embeddings, dtype="float32")

    def embed_chunks(self, chunks: list[dict]) -> tuple[list[dict], np.ndarray]:
        """
        Generates embeddings for a list of chunk dictionaries.
        Returns (chunks, embeddings_matrix).
        """
        texts = [chunk["text"] for chunk in chunks]
        embeddings = self.embed_texts(texts)
        return chunks, embeddings

import os
import numpy as np
from dotenv import load_dotenv
from google import genai
from google.genai.types import EmbedContentConfig

load_dotenv()


class EmbeddingGenerator:
    """
    Generates dense vector embeddings using Google Gemini Embeddings API
    (gemini-embedding-001). Zero local PyTorch/DLL dependencies.
    """

    def __init__(
        self,
        model_name: str = "gemini-embedding-001",
        output_dimensionality: int = 768,
    ) -> None:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key or api_key == "your_gemini_api_key_here":
            raise ValueError(
                "GEMINI_API_KEY not found. Please add your valid key to the .env file."
            )

        self.model_name = model_name
        self.output_dimensionality = output_dimensionality
        self.client = genai.Client(api_key=api_key)
        print(f"Initialized Gemini Embedder ({model_name}, dim={output_dimensionality})")

    def embed_texts(
        self,
        texts: list[str],
        batch_size: int = 50,
        task_type: str = "RETRIEVAL_DOCUMENT",
    ) -> np.ndarray:
        """
        Converts a list of strings into a 2D numpy array of L2-normalized embeddings.
        task_type: 'RETRIEVAL_DOCUMENT' for PDF chunks, 'RETRIEVAL_QUERY' for user questions.
        """
        if not texts:
            return np.array([], dtype="float32")

        all_vectors: list[list[float]] = []

        for i in range(0, len(texts), batch_size):
            batch = texts[i : i + batch_size]
            response = self.client.models.embed_content(
                model=self.model_name,
                contents=batch,
                config=EmbedContentConfig(
                    task_type=task_type,
                    output_dimensionality=self.output_dimensionality,
                ),
            )
            for emb in response.embeddings:
                all_vectors.append(emb.values)

        matrix = np.array(all_vectors, dtype="float32")

        # L2-normalize vectors for accurate cosine similarity in FAISS
        norms = np.linalg.norm(matrix, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        return matrix / norms

    def embed_chunks(self, chunks: list[dict]) -> tuple[list[dict], np.ndarray]:
        """
        Generates embeddings for a list of chunk dictionaries.
        Returns (chunks, embeddings_matrix).
        """
        texts = [chunk["text"] for chunk in chunks]
        embeddings = self.embed_texts(texts, task_type="RETRIEVAL_DOCUMENT")
        return chunks, embeddings