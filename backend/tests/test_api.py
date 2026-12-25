from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient
from backend.main import app
from backend.database.supabase_client import get_current_user

client = TestClient(app)


def override_current_user():
    return {"user_id": "test-user-123", "email": "test@example.com", "token": "fake-jwt"}


def test_health_check():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_requires_auth_for_documents():
    app.dependency_overrides.clear()
    res = client.get("/api/documents")
    assert res.status_code in (401, 403)


def test_upload_rejects_non_pdf():
    app.dependency_overrides[get_current_user] = override_current_user
    res = client.post(
        "/api/documents/upload",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    app.dependency_overrides.clear()
    assert res.status_code == 400
    assert "Only .pdf files" in res.json()["detail"]


def test_list_documents_authenticated():
    app.dependency_overrides[get_current_user] = override_current_user
    mock_sb = MagicMock()
    mock_sb.table.return_value.select.return_value.order.return_value.execute.return_value.data = [
        {"file_name": "sample.pdf", "chunk_count": 5}
    ]

    with patch("backend.api.routes.get_supabase_client", return_value=mock_sb):
        res = client.get("/api/documents")

    app.dependency_overrides.clear()
    assert res.status_code == 200
    assert res.json() == [{"file_name": "sample.pdf", "chunk_count": 5}]


def test_chat_authenticated():
    app.dependency_overrides[get_current_user] = override_current_user
    mock_sb = MagicMock()
    mock_sb.table.return_value.insert.return_value.execute.return_value.data = [{"id": "conv-1"}]

    mock_reply = {
        "answer": "Mocked RAG answer [File: sample.pdf, Page: 1].",
        "sources": [{"file_name": "sample.pdf", "page_number": 1, "score": 0.91}],
    }

    with (
        patch("backend.api.routes.get_supabase_client", return_value=mock_sb),
        patch("backend.api.state.app_state.rag.ask", return_value=mock_reply),
    ):
        res = client.post("/api/chat", json={"question": "What is RAG?"})

    app.dependency_overrides.clear()
    assert res.status_code == 200
    assert res.json()["conversation_id"] == "conv-1"
    assert res.json()["answer"] == mock_reply["answer"]
