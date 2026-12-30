import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Home,
  Menu,
  Moon,
  Settings,
  Sun,
  User,
  X,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import {
  deleteConversation,
  deleteDocument,
  getConversationDetail,
  getConversations,
  getDocuments,
  sendChatMessageStream,
  uploadPDF,
} from "../services/api";

export default function Dashboard({ user, onLogout, theme, toggleTheme }) {
  const [documents, setDocuments] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("docs");

  const avatarLetter = (user?.email || "P")[0].toUpperCase();

  const refreshData = async () => {
    try {
      const [docs, convs] = await Promise.all([getDocuments(), getConversations()]);
      setDocuments(docs);
      setConversations(convs);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleUpload = async (file) => {
    setError("");
    setStatusMsg("");
    setUploading(true);
    try {
      const res = await uploadPDF(file);
      setStatusMsg(`Uploaded "${res.file_name}" (${res.chunks_added} chunks indexed).`);
      await refreshData();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (fileName) => {
    setError("");
    try {
      await deleteDocument(fileName);
      if (selectedFile === fileName) setSelectedFile(null);
      await refreshData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSelectConv = async (convId) => {
    setError("");
    try {
      const detail = await getConversationDetail(convId);
      setActiveConvId(convId);
      setMessages(detail.messages);
      setMobileOpen(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteConv = async (convId) => {
    setError("");
    try {
      await deleteConversation(convId);
      if (activeConvId === convId) {
        setActiveConvId(null);
        setMessages([]);
      }
      await refreshData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  const handleSendMessage = async (question) => {
    setError("");
    setLoading(true);
    setMessages((prev) => [...prev, { question, answer: "", sources: [] }]);

    try {
      await sendChatMessageStream({
        question,
        conversationId: activeConvId,
        fileName: selectedFile,
        onToken: (token) => {
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            updated[updated.length - 1] = { ...last, answer: last.answer + token };
            return updated;
          });
        },
        onDone: (payload) => {
          setActiveConvId(payload.conversation_id);
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            updated[updated.length - 1] = { ...last, sources: payload.sources || [] };
            return updated;
          });
        },
      });
      await refreshData();
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grampus-shell">
      <div className="wave-bg" />

      <Sidebar
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        documents={documents}
        selectedFile={selectedFile}
        onSelectFile={setSelectedFile}
        onUpload={handleUpload}
        onDeleteDoc={handleDeleteDoc}
        uploading={uploading}
        conversations={conversations}
        activeConvId={activeConvId}
        onSelectConv={handleSelectConv}
        onNewChat={handleNewChat}
        onDeleteConv={handleDeleteConv}
        theme={theme}
        toggleTheme={toggleTheme}
        onLogout={onLogout}
      />

      <div className="grampus-main">
        <header className="grampus-topbar">
          <button
            className="mobile-hamburger"
            onClick={() => setMobileOpen(!mobileOpen)}
            title="Open menu"
          >
            <Menu size={22} strokeWidth={1.8} />
          </button>

          <div className="topbar-actions">
            <button
              className="icon-circle-btn"
              onClick={toggleTheme}
              title={theme === "dark" ? "Light Mode" : "Dark Mode"}
            >
              {theme === "dark" ? <Sun size={18} strokeWidth={1.8} /> : <Moon size={18} strokeWidth={1.8} />}
            </button>
            <button
              className="profile-circle-btn"
              onClick={onLogout}
              title={`${user?.email || "User"} (Click to Sign Out)`}
            >
              {avatarLetter}
              <span className="online-dot" />
            </button>
          </div>
        </header>

        {error && (
          <div className="error-banner global-error">
            <span className="error-row">
              <AlertTriangle size={16} strokeWidth={1.8} />
              <span>{error}</span>
            </span>
            <button onClick={() => setError("")}>
              <X size={16} strokeWidth={1.8} />
            </button>
          </div>
        )}

        {statusMsg && (
          <div className="info-banner global-info">
            <span>{statusMsg}</span>
            <button onClick={() => setStatusMsg("")}>
              <X size={16} strokeWidth={1.8} />
            </button>
          </div>
        )}

        <ChatWindow
          messages={messages}
          loading={loading}
          uploading={uploading}
          selectedFile={selectedFile}
          onSendMessage={handleSendMessage}
          onUpload={handleUpload}
          onBackHome={handleNewChat}
        />

        {/* Mobile Bottom Navigation */}
        <nav className="mobile-bottom-nav">
          <button
            className={activeNav === "chat" ? "active" : ""}
            onClick={() => {
              handleNewChat();
              setActiveNav("chat");
              setMobileOpen(false);
            }}
          >
            <Home size={19} strokeWidth={1.8} />
            <small>Chat</small>
          </button>
          <button
            className={activeNav === "history" ? "active" : ""}
            onClick={() => {
              setActiveNav("history");
              setMobileOpen(true);
            }}
          >
            <Clock size={19} strokeWidth={1.8} />
            <small>History</small>
          </button>
          <button
            className={activeNav === "settings" ? "active" : ""}
            onClick={() => {
              setActiveNav("settings");
              setMobileOpen(true);
            }}
          >
            <Settings size={19} strokeWidth={1.8} />
            <small>Settings</small>
          </button>
          <button onClick={onLogout}>
            <User size={19} strokeWidth={1.8} />
            <small>Profile</small>
          </button>
        </nav>
      </div>
    </div>
  );
}
