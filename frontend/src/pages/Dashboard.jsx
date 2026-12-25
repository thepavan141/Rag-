import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import {
    deleteConversation,
    deleteDocument,
    getConversationDetail,
    getConversations,
    getDocuments,
    sendChatMessage,
    uploadPDF,
} from "../services/api";

export default function Dashboard({ theme, toggleTheme }) {
    const [documents, setDocuments] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [conversations, setConversations] = useState([]);
    const [activeConvId, setActiveConvId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);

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
        setUploading(true);
        try {
            await uploadPDF(file);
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
            setSidebarOpen(false);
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

    const handleSendMessage = async (question) => {
        setError("");
        setLoading(true);
        try {
            const res = await sendChatMessage({
                question,
                conversationId: activeConvId,
                fileName: selectedFile,
            });
            setActiveConvId(res.conversation_id);
            setMessages((prev) => [
                ...prev,
                { question, answer: res.answer, sources: res.sources },
            ]);
            await refreshData();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="dashboard">
            <header className="topbar">
                <div className="topbar-left">
                    <button className="menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
                        ☰
                    </button>
                    <span className="brand">🔬 ResearchPilot</span>
                </div>

                <div className="topbar-right">
                    <button className="theme-btn" onClick={toggleTheme}>
                        {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
                    </button>
                </div>
            </header>

            {error && (
                <div className="error-banner global-error">
                    <span>⚠️ {error}</span>
                    <button onClick={() => setError("")}>✕</button>
                </div>
            )}

            <div className="main-layout">
                <Sidebar
                    documents={documents}
                    selectedFile={selectedFile}
                    onSelectFile={setSelectedFile}
                    onUpload={handleUpload}
                    onDeleteDoc={handleDeleteDoc}
                    uploading={uploading}
                    conversations={conversations}
                    activeConvId={activeConvId}
                    onSelectConv={handleSelectConv}
                    onNewChat={() => {
                        setActiveConvId(null);
                        setMessages([]);
                    }}
                    onDeleteConv={handleDeleteConv}
                    isOpen={sidebarOpen}
                />

                <ChatWindow
                    messages={messages}
                    loading={loading}
                    selectedFile={selectedFile}
                    onSendMessage={handleSendMessage}
                />
            </div>
        </div>
    );
}