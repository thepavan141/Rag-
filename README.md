# 🐋 Grampus — AI-Powered PDF RAG Assistant

> **Chat Smarter. Go Further.**  
> A full-stack, multi-user Retrieval-Augmented Generation (RAG) web application built with **FastAPI**, **React**, **Google Gemini**, and **Supabase**.

🌐 **Live Demo:** [https://grampus-4y72.vercel.app](https://grampus-4y72.vercel.app/)  
⚡ **Backend API Docs:** [https://grampus-c7h6.onrender.com/docs](https://grampus-c7h6.onrender.com/docs) *(Render free tier may take ~30s to wake up on first request)*

---

## ✨ Key Features

- **Multi-PDF Ingestion Pipeline:** Extracts text page-by-page with `PyMuPDF`, cleans broken hyphens/whitespace, and performs recursive overlapping chunking (`800` chars, `150` overlap).
- **Semantic + Hybrid Retrieval:** Uses `gemini-embedding-001` (`768` dimensions, L2-normalized) with Cosine Similarity and keyword overlap re-ranking.
- **Real-Time Streaming & Citations:** Server-Sent Events (SSE) token streaming from `gemini-3.5-flash-lite` with clickable `[File, Page]` source badges.
- **Multi-User Auth & Isolation:** Supabase Authentication (Email/Password & Google OAuth), JWT verification in FastAPI, and PostgreSQL **Row Level Security (RLS)**.
- **Prompt Injection Defense:** Wraps retrieved chunks in `<document_context>` tags with strict untrusted-data system instructions.
- **Responsive Dark/Light UI:** Desktop sidebar + Mobile bottom navigation, custom Grampus branding, and crisp outline icons (`lucide-react`).

---

## 🏗️ Tech Stack

- **Backend:** Python, FastAPI, Uvicorn, PyMuPDF, NumPy, Pydantic, Pytest
- **AI / RAG:** Google Gemini API (`gemini-3.5-flash-lite`, `gemini-embedding-001`)
- **Frontend:** React, Vite, Lucide Icons, CSS3
- **Database & Auth:** Supabase (PostgreSQL + RLS + JWT Auth)

---

## 🚀 Quick Start (Local Development)

### 1. Backend Setup
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
```
Create `.env` in the root folder (see `.env.example`) with your `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_KEY`, then run:
```powershell
python -m uvicorn backend.main:app --reload
```

### 2. Frontend Setup
```powershell
cd frontend
npm install
```
Create `frontend/.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then run:
```powershell
npm run dev
```

### 3. Run Tests
```powershell
python -m pytest backend/tests -v
```

---

## 📚 Documentation

- [System Architecture & Deployment](docs/architecture.md)
- [AI/ML Internship Interview Prep](docs/interview_prep.md)
