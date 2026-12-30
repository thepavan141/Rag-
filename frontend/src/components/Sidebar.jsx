import { useRef } from "react";
import {
  ArrowLeft,
  Clock,
  FileText,
  Globe,
  Info,
  LogOut,
  MessageSquarePlus,
  Moon,
  Settings,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  User,
  X,
} from "lucide-react";

export default function Sidebar({
  activeNav,
  setActiveNav,
  mobileOpen,
  setMobileOpen,
  documents,
  selectedFile,
  onSelectFile,
  onUpload,
  onDeleteDoc,
  uploading,
  conversations,
  activeConvId,
  onSelectConv,
  onNewChat,
  onDeleteConv,
  theme,
  toggleTheme,
  onOpenProfile,
  onLogout,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
      e.target.value = "";
    }
  };

  const handleBack = () => {
    setActiveNav("chat");
    setMobileOpen(false);
  };

  return (
    <>
      {mobileOpen && (
        <div className="drawer-backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`grampus-sidebar ${mobileOpen ? "open" : ""}`}>
        {/* Brand Header */}
        <div className="sidebar-brand">
          <img
            src="/grampus-logo.jpg"
            alt="Grampus"
            className="sidebar-logo grampus-logo-blend"
          />
          <div>
            <div className="brand-wordmark">
              Gram<span>pus</span>
            </div>
            <div className="brand-sub">Chat Smarter. Go Further.</div>
          </div>
          <button
            className="sidebar-mobile-close"
            onClick={() => setMobileOpen(false)}
            title="Close menu"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        {/* New Chat Orange Pill */}
        <button
          className="new-chat-pill"
          onClick={() => {
            onNewChat();
            setActiveNav("chat");
            setMobileOpen(false);
          }}
        >
          <MessageSquarePlus size={18} strokeWidth={1.9} />
          <span>New Chat</span>
        </button>

        {/* Navigation Links */}
        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeNav === "docs" ? "active" : ""}`}
            onClick={() => setActiveNav(activeNav === "docs" ? "chat" : "docs")}
          >
            <FileText size={18} strokeWidth={1.8} />
            <span>Documents ({documents.length})</span>
          </button>

          <button
            className={`nav-item ${activeNav === "history" ? "active" : ""}`}
            onClick={() => setActiveNav(activeNav === "history" ? "chat" : "history")}
          >
            <Clock size={18} strokeWidth={1.8} />
            <span>History ({conversations.length})</span>
          </button>

          <button
            className={`nav-item ${activeNav === "settings" ? "active" : ""}`}
            onClick={() => setActiveNav(activeNav === "settings" ? "chat" : "settings")}
          >
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </button>

          <button
            className={`nav-item ${activeNav === "about" ? "active" : ""}`}
            onClick={() => setActiveNav(activeNav === "about" ? "chat" : "about")}
          >
            <Info size={18} strokeWidth={1.8} />
            <span>About</span>
          </button>

          <button
            className="nav-item"
            onClick={() => {
              setMobileOpen(false);
              onOpenProfile();
            }}
          >
            <User size={18} strokeWidth={1.8} />
            <span>Profile</span>
          </button>
        </nav>

        {/* Contextual Panel inside Sidebar */}
        <div className="sidebar-panel">
          {activeNav !== "chat" && (
            <button className="panel-back-btn" onClick={handleBack}>
              <ArrowLeft size={15} strokeWidth={1.9} />
              <span>Back</span>
            </button>
          )}

          {activeNav === "docs" && (
            <div className="panel-section">
              <button
                className="outline-orange-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload size={15} strokeWidth={1.9} />
                <span>{uploading ? "Processing PDF..." : "Upload PDF"}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                hidden
                onChange={handleFileChange}
              />

              <div className="panel-list">
                <div
                  className={`panel-item ${selectedFile === null ? "active" : ""}`}
                  onClick={() => {
                    onSelectFile(null);
                    setMobileOpen(false);
                  }}
                >
                  <span className="panel-item-icon-row">
                    <Globe size={15} strokeWidth={1.8} />
                    <span>All Documents</span>
                  </span>
                </div>

                {documents.map((doc) => (
                  <div
                    key={doc.file_name}
                    className={`panel-item ${selectedFile === doc.file_name ? "active" : ""}`}
                    onClick={() => {
                      onSelectFile(doc.file_name);
                      setMobileOpen(false);
                    }}
                  >
                    <div className="panel-item-text">
                      <span className="truncate">{doc.file_name}</span>
                      <small>{doc.chunk_count} chunks</small>
                    </div>
                    <button
                      className="del-btn"
                      title="Delete PDF"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDoc(doc.file_name);
                      }}
                    >
                      <Trash2 size={14} strokeWidth={1.8} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeNav === "history" && (
            <div className="panel-section">
              <div className="panel-list">
                {conversations.length === 0 && (
                  <p className="muted-hint">No conversations yet.</p>
                )}
                {conversations.map((conv) => (
                  <div
                    key={conv.conversation_id}
                    className={`panel-item ${activeConvId === conv.conversation_id ? "active" : ""}`}
                    onClick={() => {
                      onSelectConv(conv.conversation_id);
                      setMobileOpen(false);
                    }}
                  >
                    <span className="truncate">{conv.title}</span>
                    <button
                      className="del-btn"
                      title="Delete thread"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConv(conv.conversation_id);
                      }}
                    >
                      <Trash2 size={14} strokeWidth={1.8} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeNav === "settings" && (
            <div className="panel-section settings-box">
              <button className="outline-orange-btn" onClick={toggleTheme}>
                {theme === "dark" ? <Sun size={15} strokeWidth={1.8} /> : <Moon size={15} strokeWidth={1.8} />}
                <span>{theme === "dark" ? "Switch to Light" : "Switch to Dark"}</span>
              </button>
              <button className="outline-danger-btn" onClick={onLogout}>
                <LogOut size={15} strokeWidth={1.8} />
                <span>Sign Out</span>
              </button>
            </div>
          )}

          {activeNav === "about" && (
            <div className="panel-section about-box">
              <p>
                <strong>Grampus RAG</strong> answers questions strictly from your
                uploaded PDFs with page-level citations and Supabase RLS security.
              </p>
            </div>
          )}
        </div>

        {/* Footer Badge */}
        <div className="sidebar-footer-card">
          <TrendingUp size={18} strokeWidth={1.9} className="footer-icon" />
          <div>
            <div className="footer-title">Powered by Advanced AI</div>
            <div className="footer-sub">Fast • Reliable • Helpful</div>
          </div>
        </div>
      </aside>
    </>
  );
}
