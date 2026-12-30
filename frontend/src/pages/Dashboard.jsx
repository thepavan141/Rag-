import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  FileText,
  Home,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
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

const ALL_DOCS_KEY = "__all__";

export default function Dashboard({ user, onLogout, theme, toggleTheme }) {
  const [documents, setDocuments] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [docChats, setDocChats] = useState({});
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeNav, setActiveNav] = useState("docs");
  const [profileOpen, setProfileOpen] = useState(false);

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

  const handleSelectFile = (nextFile) => {
    const currentKey = selectedFile || ALL_DOCS_KEY;
    const nextKey = nextFile || ALL_DOCS_KEY;
    if (currentKey === nextKey) return;

    // Save current document's chat thread and restore or start a separate chat for nextFile
    const updatedChats = {
      ...docChats,
      [currentKey]: { convId: activeConvId, messages },
    };
    setDocChats(updatedChats);

    const nextChat = updatedChats[nextKey] || { convId: null, messages: [] };
    setSelectedFile(nextFile);
    setActiveConvId(nextChat.convId);
    setMessages(nextChat.messages);
  };

  const handleUpload = async (file) => {
    setError("");
    setStatusMsg("");
    setUploading(true);
    try {
      const res = await uploadPDF(file);
      setStatusMsg(`Uploaded "${res.file_name}" (${res.chunks_added} chunks indexed).`);

      // Switch to a fresh separate chat scoped to the newly uploaded PDF
      const currentKey = selectedFile || ALL_DOCS_KEY;
      setDocChats((prev) => ({
        ...prev,
        [currentKey]: { convId: activeConvId, messages },
        [res.file_name]: { convId: null, messages: [] },
      }));
      setSelectedFile(res.file_name);
      setActiveConvId(null);
      setMessages([]);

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
      setDocChats((prev) => {
        const copy = { ...prev };
        delete copy[fileName];
        return copy;
      });
      if (selectedFile === fileName) {
        const allChat = docChats[ALL_DOCS_KEY] || { convId: null, messages: [] };
        setSelectedFile(null);
        setActiveConvId(allChat.convId);
        setMessages(allChat.messages);
      }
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
    const key = selectedFile || ALL_DOCS_KEY;
    setDocChats((prev) => ({ ...prev, [key]: { convId: null, messages: [] } }));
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
        onSelectFile={handleSelectFile}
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
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={onLogout}
      />

      <div className="grampus-main">
        <header className="grampus-topbar">
          <div className="topbar-left-mobile">
            <button
              className="mobile-hamburger"
              onClick={() => setMobileOpen(!mobileOpen)}
              title="Open menu"
            >
              <Menu size={22} strokeWidth={1.8} />
            </button>
            <div className="mobile-brand">
              <img src="/grampus-logo.jpg" alt="Grampus" className="mobile-brand-logo grampus-logo-blend" />
              <span className="brand-wordmark">
                Gram<span>pus</span>
              </span>
            </div>
          </div>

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
              onClick={() => setProfileOpen(true)}
              title="Open Profile"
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
            className={!profileOpen && activeNav === "chat" ? "active" : ""}
            onClick={() => {
              setProfileOpen(false);
              handleNewChat();
              setActiveNav("chat");
              setMobileOpen(false);
            }}
          >
            <Home size={19} strokeWidth={1.8} />
            <small>Chat</small>
          </button>
          <button
            className={!profileOpen && activeNav === "history" ? "active" : ""}
            onClick={() => {
              setProfileOpen(false);
              setActiveNav("history");
              setMobileOpen(true);
            }}
          >
            <Clock size={19} strokeWidth={1.8} />
            <small>History</small>
          </button>
          <button
            className={!profileOpen && activeNav === "settings" ? "active" : ""}
            onClick={() => {
              setProfileOpen(false);
              setActiveNav("settings");
              setMobileOpen(true);
            }}
          >
            <Settings size={19} strokeWidth={1.8} />
            <small>Settings</small>
          </button>
          <button
            className={profileOpen ? "active" : ""}
            onClick={() => {
              setMobileOpen(false);
              setProfileOpen(true);
            }}
          >
            <User size={19} strokeWidth={1.8} />
            <small>Profile</small>
          </button>
        </nav>
      </div>

      {/* Profile Modal */}
      {profileOpen && (
        <div className="modal-backdrop" onClick={() => setProfileOpen(false)}>
          <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
            <div className="profile-modal-header">
              <button className="panel-back-btn" onClick={() => setProfileOpen(false)}>
                <ArrowLeft size={15} strokeWidth={1.9} />
                <span>Back</span>
              </button>
              <button className="icon-close-btn" onClick={() => setProfileOpen(false)}>
                <X size={18} strokeWidth={1.8} />
              </button>
            </div>

            <div className="profile-avatar-large">{avatarLetter}</div>
            <h3>Grampus Account</h3>

            <div className="profile-info-list">
              <div className="profile-info-row">
                <Mail size={16} strokeWidth={1.8} />
                <span>{user?.email || "No email"}</span>
              </div>
              <div className="profile-info-row">
                <FileText size={16} strokeWidth={1.8} />
                <span>{documents.length} PDFs Uploaded</span>
              </div>
              <div className="profile-info-row">
                <MessageSquare size={16} strokeWidth={1.8} />
                <span>{conversations.length} Saved Threads</span>
              </div>
            </div>

            <div className="profile-modal-actions">
              <button className="outline-orange-btn" onClick={toggleTheme}>
                {theme === "dark" ? <Sun size={15} strokeWidth={1.8} /> : <Moon size={15} strokeWidth={1.8} />}
                <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
              </button>
              <button className="outline-danger-btn" onClick={onLogout}>
                <LogOut size={15} strokeWidth={1.8} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
