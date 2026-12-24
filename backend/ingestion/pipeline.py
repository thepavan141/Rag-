from pathlib import Path
import numpy as np

from backend.ingestion.pdf_extractor import extract_text_from_pdf
from backend.ingestion.text_cleaner import clean_extracted_pages
from backend.ingestion.chunker import chunk_pages
from backend.ingestion.embedder import EmbeddingGenerator


def process_pdf(
    pdf_path: str,
    chunk_size: int = 800,
    chunk_overlap: int = 150,
    embedder: EmbeddingGenerator | None = None,
) -> tuple[list[dict], np.ndarray]:
    """
    Full Phase 2 ingestion pipeline:
    1. Extract raw text + page metadata from PDF
    2. Clean text
    3. Split into overlapping chunks with metadata
    4. Generate embeddings
    """
    print(f"[1/4] Extracting text from '{Path(pdf_path).name}'...")
    raw_pages = extract_text_from_pdf(pdf_path)

    print(f"[2/4] Cleaning {len(raw_pages)} pages...")
    cleaned_pages = clean_extracted_pages(raw_pages)

    print(f"[3/4] Chunking text (size={chunk_size}, overlap={chunk_overlap})...")
    chunks = chunk_pages(cleaned_pages, chunk_size=chunk_size, chunk_overlap=chunk_overlap)

    print(f"[4/4] Generating embeddings for {len(chunks)} chunks...")
    if embedder is None:
        embedder = EmbeddingGenerator()

    chunks, embeddings = embedder.embed_chunks(chunks)
    return chunks, embeddings


if __name__ == "__main__":
    sample_pdf = Path("data/sample.pdf")

    if not sample_pdf.exists():
        print(f"Error: '{sample_pdf}' not found.")
    else:
        chunks, embeddings = process_pdf(str(sample_pdf))

        print("\n=== Pipeline Summary ===")
        print(f"Total Chunks Created : {len(chunks)}")
        print(f"Embeddings Shape     : {embeddings.shape}")

        if chunks:
            print("\n=== Sample Chunk #1 ===")
            print(f"Chunk ID   : {chunks[0]['chunk_id']}")
            print(f"File Name  : {chunks[0]['file_name']}")
            print(f"Page Number: {chunks[0]['page_number']}")
            print(f"Text Preview:\n{chunks[0]['text'][:300]}...")