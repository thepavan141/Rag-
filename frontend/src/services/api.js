import { supabase } from "./supabase";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

async function getAuthHeaders(extra = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) {
    throw new Error("Session expired. Please sign in again.");
  }
  return {
    Authorization: `Bearer ${token}`,
    ...extra,
  };
}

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
  const headers = await getAuthHeaders();

  const res = await fetch(`${API_BASE}/documents/upload`, {
    method: "POST",
    headers,
    body: formData,
  });
  return handleResponse(res);
}

export async function getDocuments() {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/documents`, { headers });
  return handleResponse(res);
}

export async function deleteDocument(fileName) {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/documents/${encodeURIComponent(fileName)}`, {
    method: "DELETE",
    headers,
  });
  return handleResponse(res);
}

export async function sendChatMessageStream({
  question,
  conversationId,
  fileName,
  topK = 5,
  onToken,
  onDone,
}) {
  const headers = await getAuthHeaders({ "Content-Type": "application/json" });
  const res = await fetch(`${API_BASE}/chat/stream`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      question,
      conversation_id: conversationId || null,
      file_name: fileName || null,
      top_k: topK,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Stream failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const payload = JSON.parse(line.slice(6));
      if (payload.token && onToken) onToken(payload.token);
      if (payload.done && onDone) onDone(payload);
    }
  }
}

export async function getConversations() {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/conversations`, { headers });
  return handleResponse(res);
}

export async function getConversationDetail(conversationId) {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/conversations/${conversationId}`, { headers });
  return handleResponse(res);
}

export async function deleteConversation(conversationId) {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/conversations/${conversationId}`, {
    method: "DELETE",
    headers,
  });
  return handleResponse(res);
}
