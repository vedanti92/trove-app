"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./components/Icon";

import Sidebar from "./components/Sidebar";
import ChatWorkspace from "./components/ChatWorkspace";
import ChatMessages from "./components/ChatMessages";
import ChatInput from "./components/ChatInput";
import DocumentLibrary from "./components/DocumentLibrary";
import AuthForm from "./components/AuthForm";

import useAuth from "../hooks/useAuth";
import useTheme from "../hooks/useTheme";
import useConversations from "../hooks/useConversations";
import useChat from "../hooks/useChat";
import useDocuments from "../hooks/useDocuments";

export default function Home() {
  // AUTHENTICATION
  const {
    token,
    authLoading,
    handleAuthSuccess,
    handleLogout: logout,
  } = useAuth();

  // THEME
  const { theme, toggleTheme } = useTheme();

  // UI STATE
  const [showDocuments, setShowDocuments] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // REFS
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  // HANDLE LOGOUT
  const handleLogout = useCallback(() => {
    logout();
    setShowDocuments(false);
    setMobileSidebarOpen(false);
  }, [logout]);

  // CONVERSATIONS
  const {
    conversations,
    conversationsLoading,
    fetchConversations,
    loadConversation,
    handleRenameConversation,
    handleDeleteConversation,
  } = useConversations(token, handleLogout);

  // CHAT
  const {
    messages,
    conversationId,
    input,
    setInput,
    loading,
    handleSubmit,
    startNewChat,
    setActiveConversation,
  } = useChat(token, handleLogout, fetchConversations);

  // DOCUMENTS
  const {
    documents,
    documentsLoading,
    documentsError,
    fetchDocuments,
    uploading,
    uploadMessage,
    handleIngest,
    deletingDocumentId,
    deleteMessage,
    handleDeleteDocument,
    clearUploadMessage,
  } = useDocuments(token, handleLogout);

  // AUTOMATICALLY SCROLL TO THE LATEST MESSAGE
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // LOAD A SPECIFIC CONVERSATION
  async function handleLoadConversation(id) {
    const conversationMessages = await loadConversation(id);

    if (conversationMessages === null) return;

    setActiveConversation(id, conversationMessages);
    setShowDocuments(false);
    setMobileSidebarOpen(false);
  }

  // DELETE A CONVERSATION
  async function handleConversationDelete(id) {
    const deleted = await handleDeleteConversation(id);

    if (deleted && conversationId === id) {
      startNewChat();
    }
  }

  // START A NEW CHAT
  function handleStartNewChat() {
    if (loading) return;

    startNewChat();
    clearUploadMessage();
    setShowDocuments(false);
    setMobileSidebarOpen(false);
  }

  // OPEN DOCUMENT LIBRARY
  async function openDocuments() {
    setShowDocuments(true);
    setMobileSidebarOpen(false);
    await fetchDocuments();
  }

  // UPLOAD AND INDEX PDF
  async function handleDocumentIngest(file) {
    await handleIngest(file, fileInputRef, showDocuments);
  }

  // SHOW LOADING SCREEN WHILE RESTORING SESSION
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading Trove...
      </div>
    );
  }

  // SHOW AUTHENTICATION SCREEN IF USER IS NOT LOGGED IN
  if (!token) {
    return (
      <AuthForm
        onAuthSuccess={handleAuthSuccess}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  const isNewChat = messages.length === 0;

  // MAIN TROVE WORKSPACE
  return (
    <div className="relative flex h-screen h-dvh overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      {/* MOBILE SIDEBAR TOGGLE */}
      <button
        type="button"
        onClick={() => setMobileSidebarOpen(true)}
        aria-label="Open sidebar"
        aria-expanded={mobileSidebarOpen}
        className="fixed left-4 top-4 z-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-sm sm:hidden"
      >
        <Icon name="menu" size={21} />
      </button>

      {/* SIDEBAR */}
      <Sidebar
        startNewChat={handleStartNewChat}
        openDocuments={openDocuments}
        loading={loading}
        showDocuments={showDocuments}
        theme={theme}
        toggleTheme={toggleTheme}
        onLogout={handleLogout}
        conversations={conversations}
        conversationsLoading={conversationsLoading}
        loadConversation={handleLoadConversation}
        conversationId={conversationId}
        handleRenameConversation={handleRenameConversation}
        handleDeleteConversation={handleConversationDelete}
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* MAIN WORKSPACE */}
      <ChatWorkspace theme={theme} toggleTheme={toggleTheme}>
        {showDocuments ? (
          /* DOCUMENT LIBRARY */
          <DocumentLibrary
            documents={documents}
            documentsLoading={documentsLoading}
            documentsError={documentsError}
            fetchDocuments={fetchDocuments}
            fileInputRef={fileInputRef}
            handleDeleteDocument={handleDeleteDocument}
            deletingDocumentId={deletingDocumentId}
            deleteMessage={deleteMessage}
            uploadMessage={uploadMessage}
            uploading={uploading}
          />
        ) : isNewChat ? (
          /* WELCOME SCREEN */
          <div className="flex flex-1 items-center bg-[var(--background)] px-4 pb-16 md:px-6">
            <div className="mx-auto w-full max-w-[680px]">
              <h2 className="text-[27px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[30px]">
                What are we researching today?
              </h2>

              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                Upload your research papers and let Trove help you explore them.
              </p>

              <ChatInput
                input={input}
                setInput={setInput}
                handleSubmit={handleSubmit}
                loading={loading}
                uploading={uploading}
                fileInputRef={fileInputRef}
                placeholder="Ask anything about your documents..."
                uploadMessage={uploadMessage}
              />
            </div>
          </div>
        ) : (
          /* CONVERSATION SCREEN */
          <>
            <div className="flex-1 overflow-y-auto bg-[var(--background)] px-4 py-8 md:px-6">
              <div className="mx-auto max-w-[760px] space-y-8">
                <ChatMessages
                  messages={messages}
                  loading={loading}
                  messagesEndRef={messagesEndRef}
                />
              </div>
            </div>

            {/* BOTTOM COMPOSER */}
            <div className="shrink-0 bg-[var(--background)] px-4 pb-6 pt-3 md:px-6">
              <div className="mx-auto max-w-[760px]">
                <ChatInput
                  input={input}
                  setInput={setInput}
                  handleSubmit={handleSubmit}
                  loading={loading}
                  uploading={uploading}
                  fileInputRef={fileInputRef}
                  placeholder="Ask a follow-up question..."
                  showUploadStatus={false}
                />

                {uploadMessage && (
                  <p
                    className={`mt-2 text-xs ${
                      uploadMessage.includes("is ready to use")
                        ? "text-[var(--success)]"
                        : uploadMessage.includes("already exists")
                          ? "text-amber-500"
                          : "text-red-500"
                    }`}
                  >
                    {uploadMessage}
                  </p>
                )}

                {uploading && (
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    Uploading document...
                  </p>
                )}
              </div>
            </div>
          </>
        )}

        {/* SHARED FILE INPUT */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => handleDocumentIngest(e.target.files?.[0])}
        />
      </ChatWorkspace>
    </div>
  );
}
