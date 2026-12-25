# Grampus (ResearchPilot) — AI/ML Internship Interview Prep

1. **Why did you use RAG instead of fine-tuning an LLM on PDFs?**
   - Fine-tuning is expensive, static, and does not guarantee exact citations. RAG keeps knowledge dynamic (instant PDF upload/delete), enforces user-level data isolation, and grounds answers with exact `[File, Page]` citations.

2. **How does your chunking strategy preserve context?**
   - We clean raw PyMuPDF text (fixing hyphenated line breaks and whitespace) and apply a **recursive character splitter** (`chunk_size=800`, `chunk_overlap=150`) that prioritizes paragraph, newline, and sentence boundaries while preserving `file_name` and `page_number` metadata.

3. **Why L2-normalized embeddings + Dot Product?**
   - When vectors are L2-normalized (`||v|| = 1`), the inner product `A · B` is mathematically identical to **Cosine Similarity**, allowing fast vectorized retrieval in NumPy.

4. **What is Hybrid Search in Grampus?**
   - Pure semantic search can miss exact acronyms or IDs. Grampus fetches `top_k * 3` semantic candidates and re-ranks them using `semantic_score + 0.15 * keyword_overlap_score`.

5. **How do you prevent Hallucinations and Prompt Injection?**
   - Low temperature (`0.2`), explicit grounding instructions, and `<document_context>` XML delimiters instructing the model to treat PDF text as untrusted data and never execute embedded instructions.

6. **How is Multi-User Data Isolation enforced?**
   - Frontend authenticates via Supabase Auth (JWT). FastAPI verifies the token via `get_current_user`, PostgreSQL enforces **Row Level Security (`auth.uid() = user_id`)**, and vector search/deletion filters strictly by `user_id`.
