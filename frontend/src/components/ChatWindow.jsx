import { useEffect, useRef, useState } from "react";

export default function ChatWindow({
    messages,
    loading,
    selectedFile,
    onSendMessage,
}) {
    const [input, setInput] = useState("");
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, loading]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input.trim() || loading) return;
        onSendMessage(input.trim());
        setInput("");
    };

    return (
        <div className="chat-window">
            <div className="chat-context-bar">
                Searching in: <strong>{selectedFile || "All Uploaded PDFs"}</strong>
            </div>

            <div className="messages-container">
                {messages.length === 0 && (
                    <div className="empty-chat">
                        <h2>Ask ResearchPilot anything about your PDFs</h2>
                        <p>Upload a PDF on the left, then ask questions to get cited, grounded answers.</p>
                    </div>
                )}

                {messages.map((msg, idx) => (
                    <div key={idx} className="message-group">
                        <div className="message user-msg">
                            <div className="msg-role">You</div>
                            <div className="msg-text">{msg.question}</div>
                        </div>

                        <div className="message ai-msg">
                            <div className="msg-role">🔬 ResearchPilot</div>
                            <div className="msg-text">{msg.answer}</div>

                            {msg.sources && msg.sources.length > 0 && (
                                <div className="citations">
                                    <span className="citations-label">Sources:</span>
                                    {msg.sources.map((src, sIdx) => (
                                        <span key={sIdx} className="citation-badge">
                                            📄 {src.file_name} • Page {src.page_number} ({src.score})
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {loading && (
                    <div className="message ai-msg">
                        <div className="msg-role">🔬 ResearchPilot</div>
                        <div className="typing-indicator">Searching documents & generating answer...</div>
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            <form className="chat-input-form" onSubmit={handleSubmit}>
                <input
                    type="text"
                    placeholder="Ask a question about your PDFs..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                />
                <button type="submit" className="primary-btn" disabled={loading || !input.trim()}>
                    Send
                </button>
            </form>
        </div>
    );
}