# Grampus (ResearchPilot) — System Architecture & Deployment Guide

## 1. System Architecture

```mermaid
flowchart LR
    U["User (React + Vite UI)"] -->|"Email / Google OAuth"| SA["Supabase Auth (JWT)"]
    U -->|"Bearer JWT + PDF / Chat"| API["FastAPI Backend"]
    API -->|"Verify JWT"| SA
    API -->|"PyMuPDF Extract + Clean + Chunk"| ING["Ingestion Pipeline"]
    ING -->|"gemini-embedding-001 (768d)"| GEM["Google Gemini API"]
    ING -->|"Store Vectors + user_id"| VEC["LocalVectorStore (NumPy)"]
    API -->|"Metadata & Chat History (RLS)"| PG["Supabase PostgreSQL"]
    API -->|"Hybrid Search (Cosine + Keyword)"| VEC
    API -->|"Grounded Prompt + Stream SSE"| GEM
```

## 2. Local vs Cloud Deployment

| Component | Local Development | Cloud Production (Free Tier) |
| :--- | :--- | :--- |
| **Frontend** | `npm run dev` (`localhost:5173`) | **Vercel** (`frontend/vercel.json`) |
| **Backend** | `uvicorn backend.main:app` (`127.0.0.1:8000`) | **Render / Railway** (`backend/Dockerfile`) |
| **Database & Auth** | Supabase Cloud | **Supabase PostgreSQL + RLS** |
| **LLM & Embeddings** | Gemini API (`gemini-3.5-flash-lite`, `gemini-embedding-001`) | **Google AI Studio API** |

### Production Checklist
1. Update `ALLOWED_ORIGINS` in `backend/config.py` with your Vercel URL.
2. Update `API_BASE` in `frontend/src/services/api.js` (or use `VITE_API_BASE` env var) to your deployed backend URL.
3. Add your Vercel URL to Supabase **Authentication → URL Configuration → Redirect URLs**.
