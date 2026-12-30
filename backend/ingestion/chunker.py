def _split_text_recursive(
    text: str,
    chunk_size: int,
    separators: list[str],
) -> list[str]:
    """
    Recursively splits text using the first separator that produces
    pieces smaller than chunk_size.
    """
    if len(text) <= chunk_size:
        return [text] if text.strip() else []

    if not separators:
        # Base case: hard split by character length
        return [text[i : i + chunk_size] for i in range(0, len(text), chunk_size)]

    sep = separators[0]
    remaining_seps = separators[1:]

    parts = text.split(sep) if sep else list(text)
    chunks: list[str] = []
    current = ""

    for part in parts:
        candidate = f"{current}{sep}{part}" if current else part
        if len(candidate) <= chunk_size:
            current = candidate
        else:
            if current.strip():
                chunks.append(current.strip())
            # If a single part is still bigger than chunk_size, recurse deeper
            if len(part) > chunk_size:
                chunks.extend(_split_text_recursive(part, chunk_size, remaining_seps))
                current = ""
            else:
                current = part

    if current.strip():
        chunks.append(current.strip())

    return chunks


def chunk_pages(
    pages: list[dict],
    chunk_size: int = 800,
    chunk_overlap: int = 150,
) -> list[dict]:
    """
    Splits cleaned PDF pages into overlapping chunks while preserving
    file_name, page_number, and unique chunk_id metadata.
    """
    if chunk_overlap >= chunk_size:
        raise ValueError("chunk_overlap must be smaller than chunk_size.")

    separators = ["\n\n", "\n", ". ", " ", ""]
    all_chunks: list[dict] = []
    global_chunk_index = 0

    for page in pages:
        raw_pieces = _split_text_recursive(page["text"], chunk_size, separators)

        for i, piece in enumerate(raw_pieces):
            # Add overlap from the end of the previous piece (snapped to word boundary)
            if i > 0 and chunk_overlap > 0:
                raw_overlap = raw_pieces[i - 1][-chunk_overlap:]
                if len(raw_pieces[i - 1]) > chunk_overlap and " " in raw_overlap:
                    raw_overlap = raw_overlap.split(" ", 1)[1]
                overlap_text = raw_overlap.strip()
                chunk_text = f"{overlap_text} {piece}".strip()
            else:
                chunk_text = piece.strip()

            all_chunks.append({
                "chunk_id": f"{page['file_name']}_p{page['page_number']}_c{global_chunk_index}",
                "file_name": page["file_name"],
                "page_number": page["page_number"],
                "chunk_index": global_chunk_index,
                "text": chunk_text,
            })
            global_chunk_index += 1

    return all_chunks