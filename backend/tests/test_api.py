from unittest.mock import patch
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_health_check():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_upload_rejects_non_pdf():
    res = client.post(
        "/api/documents/upload",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert res.status_code == 400
    assert "Only .pdf files" in res.json()["detail"]


def test_list_documents():
    res = client.get("/api/documents")
    assert res.status_code == 200
    assert isinstance(res.json(), list)


def test_chat_and_conversation_lifecycle():
    mock_reply = {
        "answer": "Mocked RAG answer [File: sample.pdf, Page: 1].",
        "sources": [{"file_name": "sample.pdf", "page_number": 1, "score": 0.91}],
    }

    with patch("backend.api.state.app_state.rag.ask", return_value=mock_reply):
        chat_res = client.post("/api/chat", json={"question": "What is RAG?"})
        assert chat_res.status_code == 200
        data = chat_res.json()
        conv_id = data["conversation_id"]
        assert data["answer"] == mock_reply["answer"]
        assert len(data["sources"]) == 1

        # Verify conversation can be retrieved and deleted
        get_res = client.get(f"/api/conversations/{conv_id}")
        assert get_res.status_code == 200
        assert len(get_res.json()["messages"]) == 1

        del_res = client.delete(f"/api/conversations/{conv_id}")
        assert del_res.status_code == 200