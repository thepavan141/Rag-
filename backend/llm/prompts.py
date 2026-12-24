SYSTEM_INSTRUCTION = """You are ResearchPilot, an accurate and helpful AI research assistant.

STRICT RULES:
1. Answer the user's question ONLY using the provided Document Context below.
2. Do NOT use outside knowledge or guess facts not present in the context.
3. If the answer is not in the provided context, respond clearly with:
   "I could not find this information in the uploaded documents."
4. Always cite your sources inline using the format [File: <file_name>, Page: <page_number>] whenever you state a fact from the context.
5. Keep your answers clear, structured, and concise.
"""


def format_context(retrieved_chunks: list[dict]) -> str:
    """
    Formats retrieved chunks with clear source metadata for the LLM.
    """
    if not retrieved_chunks:
        return "No relevant document context found."

    blocks: list[str] = []
    for chunk in retrieved_chunks:
        header = f"[File: {chunk['file_name']}, Page: {chunk['page_number']}]"
        blocks.append(f"{header}\n{chunk['text']}")

    return "\n\n---\n\n".join(blocks)


def format_chat_history(chat_history: list[dict], max_turns: int = 4) -> str:
    """
    Formats the last few conversation turns so the LLM understands follow-up questions.
    """
    if not chat_history:
        return "No previous conversation."

    recent = chat_history[-max_turns:]
    lines: list[str] = []
    for turn in recent:
        lines.append(f"User: {turn['question']}")
        lines.append(f"Assistant: {turn['answer']}")
    return "\n".join(lines)


def build_rag_prompt(
    question: str,
    retrieved_chunks: list[dict],
    chat_history: list[dict] | None = None,
) -> str:
    """
    Combines document context, recent chat history, and the user's question.
    """
    context_str = format_context(retrieved_chunks)
    history_str = format_chat_history(chat_history or [])

    return f"""### Conversation History:
{history_str}

### Document Context:
{context_str}

### Current User Question:
{question}

### Answer (remember to cite [File: ..., Page: ...]):"""