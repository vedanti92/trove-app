"use client";

import { useEffect, useRef, useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatWorkspace from "./components/ChatWorkspace";
import ChatMessages from "./components/ChatMessages";
import ChatInput from "./components/ChatInput";
import DocumentLibrary from "./components/DocumentLibrary";
import AuthForm from "./components/AuthForm";

export default function Home() {
  // CHAT STATE
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // AUTHENTICATION STATE
  const [token, setToken] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // THEME STATE
  const [theme, setTheme] = useState("light");
  const [themeReady, setThemeReady] = useState(false);

  // DOCUMENT UPLOAD STATE
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  // DOCUMENT LIBRARY STATE
  const [documents, setDocuments] = useState([]);
  const [showDocuments, setShowDocuments] = useState(false);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentsError, setDocumentsError] = useState("");

  // DOCUMENT DELETE STATE
  const [deletingDocumentId, setDeletingDocumentId] = useState(null);
  const [deleteMessage, setDeleteMessage] = useState("");

  // REFS
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  // RESTORE SESSION ON PAGE LOAD
  useEffect(() => {
    async function restoreSession() {
      const savedToken = localStorage.getItem("trove-token");

      if (!savedToken) {
        setAuthLoading(false);
        return;
      }

      try {
        const res = await fetch("http://localhost:8000/auth/me", {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        });

        if (!res.ok) {
          throw new Error("Session expired");
        }

        setToken(savedToken);
      } catch {
        localStorage.removeItem("trove-token");
      } finally {
        setAuthLoading(false);
      }
    }

    restoreSession();
  }, []);

  // AUTOMATICALLY SCROLL TO THE LATEST MESSAGE
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // AUTO-DISMISS UPLOAD NOTIFICATIONS
  useEffect(() => {
    if (!uploadMessage || uploading) return;

    const timer = setTimeout(() => {
      setUploadMessage("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [uploadMessage, uploading]);

  // AUTO-DISMISS DELETE NOTIFICATIONS
  useEffect(() => {
    if (!deleteMessage) return;

    const timer = setTimeout(() => {
      setDeleteMessage("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [deleteMessage]);

  // LOAD SAVED THEME
  useEffect(() => {
    const savedTheme = localStorage.getItem("trove-theme");

    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }

    setThemeReady(true);
  }, []);

  // APPLY AND SAVE THEME
  useEffect(() => {
    if (!themeReady) return;

    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("trove-theme", theme);
  }, [theme, themeReady]);

  // FETCH CONVERSATIONS WHEN TOKEN CHANGES
  useEffect(() => {
    if (token) {
      fetchConversations();
    } else {
      setConversations([]);
    }
  }, [token]);

  // FETCH UPLOADED DOCUMENTS

  async function fetchDocuments() {
    if (!token) return;

    setDocumentsLoading(true);
    setDocumentsError("");

    try {
      const res = await fetch("http://localhost:8000/documents", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (!res.ok) {
        throw new Error(data.detail || "Failed to retrieve documents.");
      }

      setDocuments(data);
    } catch (error) {
      setDocumentsError(error.message || "Could not connect to the server.");
    } finally {
      setDocumentsLoading(false);
    }
  }

  // FETCH CONVERSATIONS
  async function fetchConversations() {
    if (!token) return;

    setConversationsLoading(true);

    try {
      const res = await fetch("http://localhost:8000/conversations", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (!res.ok) {
        throw new Error(data.detail || "Failed to fetch conversations.");
      }

      setConversations(data);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setConversationsLoading(false);
    }
  }

  // LOAD A SPECIFIC CONVERSATION
  async function loadConversation(id) {
    if (!token) return;

    try {
      const res = await fetch(
        `http://localhost:8000/conversations/${id}/messages`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await res.json();

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (!res.ok) {
        throw new Error(data.detail || "Failed to load conversation.");
      }

      setConversationId(id);

      setMessages(
        data.map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
        })),
      );

      setShowDocuments(false);
    } catch (error) {
      console.error("Error loading conversation:", error);
    }
  }

  // RENAME A CONVERSATION
  async function handleRenameConversation(id, title) {
    try {
      const res = await fetch(`http://localhost:8000/conversations/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title }),
      });

      const data = await res.json();

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (!res.ok) {
        throw new Error(data.detail || "Failed to rename conversation.");
      }

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === id ? data : conversation,
        ),
      );
    } catch (error) {
      console.error("Error renaming conversation:", error);
    }
  }

  // DELETE A CONVERSATION
  async function handleDeleteConversation(id) {
    try {
      const res = await fetch(`http://localhost:8000/conversations/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail || "Failed to delete conversation.");
      }

      setConversations((prev) =>
        prev.filter((conversation) => conversation.id !== id),
      );

      if (conversationId === id) {
        setConversationId(null);
        setMessages([]);
      }
    } catch (error) {
      console.error("Error deleting conversation:", error);
    }
  }

  // DELETE A DOCUMENT FROM THE KNOWLEDGE BASE
  const handleDeleteDocument = async (documentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingDocumentId(documentId);
    setDeleteMessage("");

    try {
      const res = await fetch(`http://localhost:8000/documents/${documentId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Failed to delete document.");
      }

      await fetchDocuments();

      setDeleteMessage("Document deleted successfully.");
    } catch (error) {
      setDeleteMessage(error.message || "Could not delete the document.");
    } finally {
      setDeletingDocumentId(null);
    }
  };

  // OPEN DOCUMENT LIBRARY
  async function openDocuments() {
    setShowDocuments(true);
    await fetchDocuments();
  }

  // START A NEW CHAT
  function startNewChat() {
    if (loading) return;

    setMessages([]);
    setConversationId(null);
    setInput("");
    setUploadMessage("");
    setShowDocuments(false);
  }

  // HANDLE AUTHENTICATION SUCCESS
  function handleAuthSuccess(accessToken) {
    localStorage.setItem("trove-token", accessToken);
    setToken(accessToken);
  }

  // HANDLE LOGOUT
  function handleLogout() {
    localStorage.removeItem("trove-token");

    setToken(null);
    setMessages([]);
    setConversationId(null);
    setInput("");
    setShowDocuments(false);
  }

  // SEND MESSAGE TO TROVE

  async function handleSubmit(e) {
    e.preventDefault();

    const message = input.trim();

    if (!message || loading) return;

    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role: "user",
        content: message,
      },
    ]);

    setInput("");
    setLoading(true);

    try {
      let activeConversationId = conversationId;

      // Create a conversation if this is a new chat
      if (!activeConversationId) {
        const conversationRes = await fetch(
          "http://localhost:8000/conversations",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              title: "New Chat",
            }),
          },
        );

        const conversationData = await conversationRes.json();

        if (conversationRes.status === 401) {
          handleLogout();
          return;
        }

        if (!conversationRes.ok) {
          throw new Error(
            conversationData.detail || "Failed to create conversation.",
          );
        }

        activeConversationId = conversationData.id;
        setConversationId(activeConversationId);

        await fetchConversations();
      }

      // Send the message to Trove
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          conversation_id: activeConversationId,
          message,
        }),
      });

      const data = await res.json();

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (!res.ok) {
        throw new Error(data.detail || "Failed to get a response from Trove.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.response,
          sources: data.sources || [],
        },
      ]);

      await fetchConversations();
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: error.message || "Could not reach Trove.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // UPLOAD AND INDEX PDF DOCUMENT
  async function handleIngest(file) {
    if (!file || uploading) return;

    // CLEAR INPUT SO THE SAME FILE CAN BE SELECTED AGAIN
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    // VALIDATE FILE TYPE
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadMessage("Only PDF files are supported.");
      return;
    }

    // VALIDATE FILE SIZE (10 MB MAXIMUM)
    if (file.size > 10 * 1024 * 1024) {
      setUploadMessage("PDF file size cannot exceed 10 MB.");
      return;
    }

    // VALIDATE EMPTY FILE
    if (file.size === 0) {
      setUploadMessage("The selected file is empty.");
      return;
    }

    setUploading(true);
    setUploadMessage(`Adding ${file.name}...`);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("http://localhost:8000/ingest", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Failed to upload PDF.");
      }

      setUploadMessage(`${file.name} is ready to use!`);

      // REFRESH DOCUMENT LIBRARY AFTER SUCCESSFUL UPLOAD
      if (showDocuments) {
        await fetchDocuments();
      }
    } catch (error) {
      if (error.message.includes("already been uploaded")) {
        setUploadMessage(
          `${file.name} already exists in your document library.`,
        );
      } else {
        setUploadMessage(error.message || "Error uploading document.");
      }
    } finally {
      setUploading(false);
    }
  }

  // TOGGLE THEME
  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  }

  const isNewChat = messages.length === 0;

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

  // MAIN TROVE WORKSPACE
  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      {/* SIDEBAR */}
      <Sidebar
        startNewChat={startNewChat}
        openDocuments={openDocuments}
        loading={loading}
        showDocuments={showDocuments}
        theme={theme}
        toggleTheme={toggleTheme}
        onLogout={handleLogout}
        conversations={conversations}
        conversationsLoading={conversationsLoading}
        loadConversation={loadConversation}
        conversationId={conversationId}
        handleRenameConversation={handleRenameConversation}
        handleDeleteConversation={handleDeleteConversation}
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
          onChange={(e) => handleIngest(e.target.files?.[0])}
        />
      </ChatWorkspace>
    </div>
  );
}
