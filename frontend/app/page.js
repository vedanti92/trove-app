"use client";

import { useRef, useState } from "react";
import Icon from "./components/Icon";
import Sidebar from "./components/Sidebar";
import ChatWorkspace from "./components/ChatWorkspace";
import ChatMessages from "./components/ChatMessages";
import ChatInput from "./components/ChatInput";
import DocumentLibrary from "./components/DocumentLibrary";

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [showDocuments, setShowDocuments] = useState(false);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentsError, setDocumentsError] = useState("");

  async function fetchDocuments() {
    setDocumentsLoading(true);
    setDocumentsError("");

    try {
      const res = await fetch("http://localhost:8000/documents");

      const data = await res.json();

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

  async function openDocuments() {
    setShowDocuments(true);
    await fetchDocuments();
  }

  function startNewChat() {
    if (loading) return;

    setMessages([]);
    setInput("");
    setUploadMessage("");
    setSelectedFile(null);
    setShowDocuments(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const message = input.trim();

    if (!message || loading) return;

    const conversationHistory = messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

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
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history: conversationHistory,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Failed to get a response from Trove.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.response,
        },
      ]);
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

  async function handleIngest(file) {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadMessage("Only PDF files are supported.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadMessage("PDF file size cannot exceed 10 MB.");
      return;
    }

    if (file.size === 0) {
      setUploadMessage("The selected file is empty.");
      return;
    }

    setSelectedFile(file);
    setUploading(true);
    setUploadMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("http://localhost:8000/ingest", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Failed to upload PDF.");
      }

      setUploadMessage(
        `Successfully uploaded ${file.name} · ${data.chunks_created} chunks created`,
      );

      if (showDocuments) {
        await fetchDocuments();
      }
    } catch (error) {
      setUploadMessage(error.message || "Error uploading document.");
    } finally {
      setUploading(false);
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  const isNewChat = messages.length === 0;

  return (
    <div className="flex h-screen overflow-hidden bg-[#fbfafc] text-[#302d3b]">
      {/* SIDEBAR */}
      <Sidebar
        startNewChat={startNewChat}
        openDocuments={openDocuments}
        loading={loading}
        showDocuments={showDocuments}
      />

      {/* MAIN WORKSPACE */}
      <ChatWorkspace>
        {/* TOP RIGHT LABEL */}
        <header className="flex h-[76px] shrink-0 items-center justify-end px-8 max-sm:px-5">
          <span className="rounded-full bg-[#f0eef5] px-4 py-2 text-xs font-medium text-[#716b80]">
            Research workspace
          </span>
        </header>

        {/* CHAT AREA */}
        <section className="flex min-h-0 flex-1 flex-col">
          {showDocuments ? (
            /* DOCUMENT LIBRARY */
            <DocumentLibrary
              documents={documents}
              documentsLoading={documentsLoading}
              documentsError={documentsError}
              fetchDocuments={fetchDocuments}
              fileInputRef={fileInputRef}
            />
          ) : isNewChat ? (
            <div className="flex flex-1 items-center px-4 pb-16 md:px-6">
              <div className="mx-auto w-full max-w-[680px]">
                <h2 className="text-[27px] font-semibold tracking-tight text-[#302d3b] sm:text-[30px]">
                  What are we researching today?
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#858194]">
                  Upload your research papers and let Trove help you explore
                  them.
                </p>

                {/* COMPOSER */}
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

                {/* UPLOAD STATUS */}
                {uploadMessage && (
                  <p
                    className={`mt-3 text-xs ${
                      uploadMessage.startsWith("Successfully")
                        ? "text-[#438c70]"
                        : "text-red-500"
                    }`}
                  >
                    {uploadMessage}
                  </p>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => handleIngest(e.target.files?.[0])}
                />
              </div>
            </div>
          ) : (
            <>
              {/* CONVERSATION */}
              <div className="flex-1 overflow-y-auto px-4 py-8 md:px-6">
                <div className="mx-auto max-w-[760px] space-y-8">
                  <ChatMessages
                    messages={messages}
                    loading={loading}
                    messagesEndRef={messagesEndRef}
                  />
                </div>
              </div>

              {/* BOTTOM COMPOSER */}
              <div className="shrink-0 px-4 pb-6 pt-3 md:px-6">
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
                    <p className="mt-2 text-xs text-[#438c70]">
                      {uploadMessage}
                    </p>
                  )}

                  {uploading && (
                    <p className="mt-2 text-xs text-[#898696]">
                      Uploading document...
                    </p>
                  )}
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => handleIngest(e.target.files?.[0])}
              />
            </>
          )}
        </section>
      </ChatWorkspace>
    </div>
  );
}
