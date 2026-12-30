import re


def clean_text(text: str) -> str:
    """
    Cleans raw text extracted from a PDF page:
    - Fixes hyphenated line breaks (e.g., 'docu-\nment' -> 'document')
    - Normalizes multiple newlines and spaces
    - Removes non-printable control characters
    """
    if not text:
        return ""

    # 1. Fix words split across lines with a hyphen
    text = re.sub(r"(\w+)-\n(\w+)", r"\1\2", text)

    # 2. Replace single newlines inside paragraphs with spaces, keep paragraph breaks
    text = re.sub(r"(?<!\n)\n(?!\n)", " ", text)

    # 3. Collapse 3+ newlines into double newline (paragraph separator)
    text = re.sub(r"\n{3,}", "\n\n", text)

    # 4. Collapse multiple spaces/tabs into a single space
    text = re.sub(r"[ \t]+", " ", text)

    # 5. Remove non-printable control characters while preserving Unicode text/punctuation
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", text)

    return text.strip()


def clean_extracted_pages(pages: list[dict]) -> list[dict]:
    """
    Applies clean_text to every extracted page dictionary.
    Filters out pages that become empty after cleaning.
    """
    cleaned_pages: list[dict] = []

    for page in pages:
        cleaned = clean_text(page.get("text", ""))
        if cleaned:
            cleaned_pages.append({
                "file_name": page["file_name"],
                "page_number": page["page_number"],
                "text": cleaned,
            })

    return cleaned_pages