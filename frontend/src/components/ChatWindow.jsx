import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  FileText,
  Globe,
  Loader2,
  Paperclip,
  Send,
  ShieldCheck,
  Zap,
} from "lucide-react";

const FEATURE_CARDS = [
  {
    Icon: Zap,
    title: "Instant Answers",
    prompt: "Summarize the key points of this document in 5 bullets",
  },
  {
    Icon: BookOpen,
    title: "Learn Anything",
    prompt: "Explain the core concepts and definitions simply",
  },
  {
    Icon: BarChart3,
    title: "Boost Productivity",
    prompt: "List the main findings and actionable takeaways",
  },
  {
    Icon: ShieldCheck,
    title: "Always Secure",
    prompt: "What conclusions or recommendations are stated in the PDF?",
  },
];

export default function ChatWindow({
  messages,
  loading,
  uploading,
  selectedFile,
  onSendMessage,
  onUpload,
  onBackHome,
}) {
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);
  const attachRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSendMessage(input.trim());
    setInput("");
  };

  const handleAttach = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
      e.target.value = "";
    }
  };

  const inputBar = (
    <form className="grampus-input-bar" onSubmit={handleSubmit}>
      <button
        type="button"
        className="attach-icon-btn"
        onClick={() => attachRef.current?.click()}
        disabled={uploading}
        title={uploading ? "Uploading PDF..." : "Attach PDF"}
      >
        {uploading ? (
          <Loader2 size={19} strokeWidth={1.8} className="spin" />
        ) : (
          <Paperclip size={19} strokeWidth={1.8} />
        )}
      </button>
      <input
        ref={attachRef}
        type="file"
        accept=".pdf"
        hidden
        onChange={handleAttach}
      />

      <input
        type="text"
        placeholder={
          selectedFile ? `Ask about ${selectedFile}...` : "Type your message..."
        }
        value={input}
        onChange={(e) => setInput(e.target.value)}
        disabled={loading}
      />

      <button
        type="submit"
        className="send-orange-btn"
        disabled={loading || !input.trim()}
        title="Send message"
      >
        <Send size={17} strokeWidth={2} />
      </button>
    </form>
  );

  return (
    <div className="grampus-chat-area">
      {messages.length === 0 ? (
        <div className="grampus-hero">
          <div className="hero-inner">
            <img
              src="/grampus-logo.jpg"
              alt="Grampus"
              className="hero-grampus-logo grampus-logo-blend"
            />
            <h1 className="brand-wordmark hero-title">
              Gram<span>pus</span>
            </h1>
            <p className="hero-tagline">Chat Smarter. Go Further.</p>

            <div className="active-doc-badge">
              {selectedFile ? <FileText size={14} strokeWidth={1.9} /> : <Globe size={14} strokeWidth={1.9} />}
              <span>{selectedFile ? `Chatting with: ${selectedFile}` : "Scope: All Documents"}</span>
            </div>

            <div className="feature-cards-grid">
              {FEATURE_CARDS.map(({ Icon, title, prompt }) => (
                <button
                  key={title}
                  type="button"
                  className="feature-card"
                  onClick={() => onSendMessage(prompt)}
                >
                  <Icon size={22} strokeWidth={1.8} className="feature-icon" />
                  <span className="feature-title">{title}</span>
                </button>
              ))}
            </div>

            <div className="hero-input-wrap">{inputBar}</div>
          </div>
        </div>
      ) : (
        <>
          <div className="chat-subbar">
            <button type="button" className="back-pill-btn" onClick={onBackHome}>
              <ArrowLeft size={15} strokeWidth={1.9} />
              <span>Back</span>
            </button>
            <span className="chat-scope-label">
              {selectedFile ? `📄 ${selectedFile}` : "All Documents"}
            </span>
          </div>

          <div className="messages-scroll">
            <div className="messages-stack">
              {messages.map((msg, idx) => (
                <div key={idx} className="msg-pair">
                  <div className="msg-bubble user">
                    <div className="msg-content">{msg.question}</div>
                  </div>

                  <div className="msg-bubble ai">
                    <div className="ai-meta">
                      <img
                        src="/grampus-logo.jpg"
                        alt="Grampus"
                        className="ai-avatar-img grampus-logo-blend"
                      />
                      <span>Grampus</span>
                    </div>
                    <div className="msg-content">
                      {msg.answer ||
                        (loading && idx === messages.length - 1
                          ? "Thinking..."
                          : "")}
                    </div>

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="citations-row">
                        <span className="citations-tag">Sources:</span>
                        {msg.sources.map((src, sIdx) => (
                          <span key={sIdx} className="citation-pill">
                            <FileText size={13} strokeWidth={1.8} />
                            <span>
                              {src.file_name} • p.{src.page_number} (
                              {Math.round(src.score * 100)}%)
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          </div>

          <div className="chat-footer-bar">{inputBar}</div>
        </>
      )}
    </div>
  );
}
