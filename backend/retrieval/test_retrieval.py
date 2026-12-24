from pathlib import Path
from backend.ingestion.pipeline import process_pdf
from backend.ingestion.embedder import EmbeddingGenerator
from backend.retrieval.vector_store import LocalVectorStore
from backend.retrieval.retriever import Retriever


def run_test() -> None:
    sample_pdf = Path("data/sample.pdf")
    index_dir = "data/vector_index"

    if not sample_pdf.exists():
        print(f"Error: '{sample_pdf}' not found.")
        return

    embedder = EmbeddingGenerator()

    # 1. Process PDF and build Vector Store
    chunks, embeddings = process_pdf(str(sample_pdf), embedder=embedder)
    store = LocalVectorStore(dimension=embeddings.shape[1])
    store.add_embeddings(chunks, embeddings)
    store.save(index_dir)

    # 2. Reload index from disk
    loaded_store = LocalVectorStore.load(index_dir)
    retriever = Retriever(vector_store=loaded_store, embedder=embedder)

    # 3. Test semantic + hybrid search
    query = input("\nEnter a question to search inside sample.pdf: ").strip()
    if not query:
        query = "What is this document about?"

    results = retriever.retrieve(query=query, top_k=3, file_name=sample_pdf.name)

    print(f"\n=== Top {len(results)} Retrieved Chunks for: '{query}' ===")
    for rank, res in enumerate(results, start=1):
        print(
            f"\n[{rank}] File: {res['file_name']} | Page: {res['page_number']} "
            f"| Semantic: {res.get('semantic_score', res['score']):.4f} "
            f"| Hybrid: {res.get('hybrid_score', res['score']):.4f}"
        )
        print(f"Text: {res['text'][:300]}...")


if __name__ == "__main__":
    run_test()