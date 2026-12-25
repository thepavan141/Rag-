const API_BASE = "http://127.0.0.1:8000/api";

async function handleResponse(res) {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data.detail || `Request failed (${res.status})`);
    }
    return data;
}

export async function uploadPDF(file) {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/documents/upload`, {
        method: "POST",
        body: formData,
    });
    return handleResponse(res);
}

export async function getDocuments() {
    const res = await fetch(`${API_BASE}/documents`);
    return handleResponse(res);
}

export async function deleteDocument(fileName) {
    const res = await fetch(`${API_BASE}/documents/${encodeURIComponent(fileName)}`, {
        method: "DELETE",
    });
    return handleResponse(res);
}

export async function sendChatMessage({ question, conversationId, fileName, topK = 5 }) {
    const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            question,
            conversation_id: conversationId || null,
            file_name: fileName || null,
            top_k: topK,
        }),
    });
    return handleResponse(res);
}

export async function getConversations() {
    const res = await fetch(`${API_BASE}/conversations`);
    return handleResponse(res);
}

export async function getConversationDetail(conversationId) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}`);
    return handleResponse(res);
}

export async function deleteConversation(conversationId) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}`, {
        method: "DELETE",
    });
    return handleResponse(res);
}