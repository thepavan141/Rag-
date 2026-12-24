from pathlib import Path
import fitz  # PyMuPDF


def extract_text_from_pdf(pdf_path: str) -> list[dict]:
    """
    Extracts text page-by-page from a PDF file.
    Returns a list of dictionaries containing page number and extracted text.
    """
    file_path = Path(pdf_path)

    if not file_path.exists():
        raise FileNotFoundError(f"PDF file not found: {pdf_path}")

    if file_path.suffix.lower() != ".pdf":
        raise ValueError(f"Invalid file type. Expected a .pdf file, got: {file_path.suffix}")

    extracted_pages: list[dict] = []

    try:
        # Open the PDF document
        with fitz.open(file_path) as doc:
            for page_index, page in enumerate(doc):
                text = page.get_text("text").strip()
                if text:  # Skip completely empty pages
                    extracted_pages.append({
                        "file_name": file_path.name,
                        "page_number": page_index + 1,  # 1-indexed for human readability
                        "text": text,
                    })
    except Exception as e:
        raise RuntimeError(f"Failed to read PDF '{file_path.name}': {e}")

    return extracted_pages


if __name__ == "__main__":
    # Quick test using a sample PDF in the data/ folder
    sample_pdf = Path("data/sample.pdf")

    if not sample_pdf.exists():
        print(f"Please place any PDF file at '{sample_pdf}' and run this script again.")
    else:
        pages = extract_text_from_pdf(str(sample_pdf))
        print(f"Successfully extracted {len(pages)} non-empty pages from '{sample_pdf.name}'.\n")

        if pages:
            first_page = pages[0]
            print(f"--- Preview (Page {first_page['page_number']}) ---")
            print(first_page["text"][:400])  # Print first 400 characters