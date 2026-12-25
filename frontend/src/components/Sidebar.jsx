import { useRef } from "react";

export default function Sidebar({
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
    isOpen,
}) {
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            onUpload(file);
            e.target.value = "";
        }
    };

    return (
        <aside className={`sidebar ${isOpen ? "open" : ""}`}>
            <button className="primary-btn new-chat-btn" onClick={onNewChat}>
                + New Chat
            </button>

            {/* PDF Upload */}
            <div className="sidebar-section">
                <div className="section-header">
                    <span>📄 Document Library ({documents.length})</span>
                    <button
                        className="small-btn"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                    >
                        {uploading ? "Uploading..." : "+ Upload PDF"}
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf"
                        hidden
                        onChange={handleFileChange}
                    />
                </div>

                <div className="item-list">
                    <div
                        className={`list-item ${selectedFile === null ? "active" : ""}`}
                        onClick={() => onSelectFile(null)}
                    >
                        <span>🌐 All Documents</span>
                    </div>

                    {documents.map((doc) => (
                        <div
                            key={doc.file_name}
                            className={`list-item ${selectedFile === doc.file_name ? "active" : ""}`}
                            onClick={() => onSelectFile(doc.file_name)}
                        >
                            <div className="item-info">
                                <span className="item-name" title={doc.file_name}>
                                    {doc.file_name}
                                </span>
                                <small>{doc.chunk_count} chunks</small>
                            </div>
                            <button
                                className="icon-delete-btn"
                                title="Delete PDF"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteDoc(doc.file_name);
                                }}
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat History */}
            <div className="sidebar-section">
                <div className="section-header">
                    <span>💬 Chat History</span>
                </div>
                <div className="item-list">
                    {conversations.length === 0 && (
                        <p className="empty-hint">No conversations yet.</p>
                    )}
                    {conversations.map((conv) => (
                        <div
                            key={conv.conversation_id}
                            className={`list-item ${activeConvId === conv.conversation_id ? "active" : ""}`}
                            onClick={() => onSelectConv(conv.conversation_id)}
                        >
                            <span className="item-name" title={conv.title}>
                                {conv.title}
                            </span>
                            <button
                                className="icon-delete-btn"
                                title="Delete Chat"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteConv(conv.conversation_id);
                                }}
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </aside>
    );
}