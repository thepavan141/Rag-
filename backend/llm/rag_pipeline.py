from backend.ingestion.embedder import EmbeddingGenerator
from backend.retrieval.vector_store import LocalVectorStore
from backend.retrieval.retriever import Retriever
from backend.llm.llm_client import GeminiLLMClient
from backend.llm.prompts import SYSTEM_INSTRUCTION, build_rag_prompt


class ResearchPilotRAG:
    """
    End-to-end RAG pipeline: retrieves relevant PDF chunks,
    builds a grounded prompt with conversation history, and generates a cited answer.
    """

    def __init__(
        self,
        retriever: Retriever,
        llm_client: GeminiLLMClient,
    ) -> None:
        self.retriever = retriever
        self.llm_client = llm_client

    def ask(
        self,
        question: str,
        chat_history: list[dict] | None = None,
        top_k: int = 5,
        file_name: str | None = None,
        user_id: str | None = None,
    ) -> dict:
        """
        Answers a user question and returns both the answer and structured source citations.
        """
        if not question.strip():
            raise ValueError("Question cannot be empty.")

        greetings = {"hi", "hello", "hey", "hii", "hola", "thanks", "thank you", "who are you"}
        if question.strip().lower().rstrip("!?.,") in greetings:
            answer = self.llm_client.generate(
                prompt=question,
                system_instruction=SYSTEM_INSTRUCTION,
                temperature=0.3,
            )
            return {"answer": answer, "sources": []}

        # 1. Retrieve relevant chunks
        retrieved_chunks = self.retriever.retrieve(
            query=question,
            top_k=top_k,
            file_name=file_name,
            hybrid=True,
            user_id=user_id,
        )

        # 2. Guard against empty retrieval
        if not retrieved_chunks:
            return {
                "answer": "I could not find this information in the uploaded documents.",
                "sources": [],
            }

        # 3. Build grounded prompt & call Gemini
        prompt = build_rag_prompt(
            question=question,
            retrieved_chunks=retrieved_chunks,
            chat_history=chat_history,
        )
        answer = self.llm_client.generate(
            prompt=prompt,
            system_instruction=SYSTEM_INSTRUCTION,
            temperature=0.2,
        )

        # 4. Deduplicate source citations for clean UI display
        seen = set()
        sources: list[dict] = []
        for chunk in retrieved_chunks:
            key = (chunk["file_name"], chunk["page_number"])
            if key not in seen:
                seen.add(key)
                sources.append({
                    "file_name": chunk["file_name"],
                    "page_number": chunk["page_number"],
                    "score": round(chunk.get("hybrid_score", chunk["score"]), 4),
                })

        return {
            "answer": answer,
            "sources": sources,
        }


if __name__ == "__main__":
    print("Loading ResearchPilot RAG Chatbot...")
    embedder = EmbeddingGenerator()
    store = LocalVectorStore.load("data/vector_index")
    retriever = Retriever(vector_store=store, embedder=embedder)
    llm = GeminiLLMClient()
    rag = ResearchPilotRAG(retriever=retriever, llm_client=llm)

    history: list[dict] = []
    print("\nResearchPilot is ready! Type 'exit' to quit.\n")

    while True:
        user_q = input("You: ").strip()
        if user_q.lower() in {"exit", "quit"}:
            print("Goodbye!")
            break
        if not user_q:
            continue

        result = rag.ask(question=user_q, chat_history=history)

        print(f"\nResearchPilot:\n{result['answer']}\n")
        if result["sources"]:
            print("Sources Referenced:")
            for src in result["sources"]:
                print(f"  - {src['file_name']} (Page {src['page_number']}, Score: {src['score']})")
        print("-" * 50)

        history.append({"question": user_q, "answer": result["answer"]})