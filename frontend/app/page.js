"use client";

import { useState } from "react";
import Head from "next/head";

export default function Home() {
  // Track conversation messages, input field, loading state, and agent reasoning steps
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [agentSteps, setAgentSteps] = useState([]);

  const [showIngest, setShowIngest] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  // Send the user's message to the backend /chat endpoint
  async function handleSubmit(e) {
    e.preventDefault();

    const message = input.trim();

    if (!message || loading) return;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };

    // Prepare previous conversation messages for the backend
    const conversationHistory = messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setAgentSteps([{ type: "start", query: message }]);

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

      setAgentSteps(data.agent_steps || []);
      setInput("");
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: error.message || "Could not reach the research agent.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }


  // Upload a PDF document to the backend /ingest endpoint
  async function handleIngest(e) {
    e.preventDefault();
    const form = e.currentTarget;

    if (!selectedFile) {
      setUploadMessage("Please select a PDF file.");
      return;
    }

    // Validate file type
    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setUploadMessage("Only PDF files are supported.");
      return;
    }

    // Validate file size (10 MB maximum)
    if (selectedFile.size > 10 * 1024 * 1024) {
      setUploadMessage("PDF file size cannot exceed 10 MB.");
      return;
    }

    setUploading(true);
    setUploadMessage("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("http://localhost:8000/ingest", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Failed to upload PDF.");
      }

      setUploadMessage(
        `${data.message} (${data.chunks_created} chunks created)`,
      );

      setSelectedFile(null);
      form.reset();
    } catch (error) {
      setUploadMessage(error.message || "Error uploading document.");
    } finally {
      setUploading(false);
    }
  }

  // Return a Tailwind color class based on the agent step type
  function getStepBadge(step) {
    switch (step.type) {
      case "start":
        return "bg-blue-100 text-blue-800";
      case "tool_call":
        return "bg-yellow-100 text-yellow-800";
      case "response":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  }

  // Return a human-readable label for each agent step
  function getStepLabel(step) {
    switch (step.type) {
      case "start":
        return "Routing Query";
      case "tool_call":
        return "Calling: " + (step.tools || []).join(", ");
      case "response":
        return "Answer Generated";
      default:
        return step.type;
    }
  }

  return (
    <>
      <Head>
        <title>AI Research Agent</title>
      </Head>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Header with document ingestion toggle */}
        <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">AI Research Agent</h1>
          <button
            onClick={() => setShowIngest(!showIngest)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
          >
            {showIngest ? "Close" : "Add Document"}
          </button>
        </header>

        {/* PDF upload form - only visible when toggled */}
        {showIngest && (
          <div className="bg-white border-b px-6 py-4">
            <form onSubmit={handleIngest} className="space-y-3 max-w-2xl">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Research Paper (PDF)
                </label>

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  required
                  onChange={(e) => {
                    setSelectedFile(e.target.files[0] || null);
                    setUploadMessage("");
                  }}
                  className="w-full text-sm border rounded-lg p-2"
                  disabled={uploading}
                />

                <p className="text-xs text-gray-500 mt-1">
                  Maximum file size: 10 MB
                </p>
              </div>

              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm disabled:opacity-50"
              >
                {uploading ? "Uploading..." : "Upload PDF"}
              </button>

              {uploadMessage && (
                <p className="text-sm text-gray-700">
                  {uploadMessage}
                </p>
              )}
            </form>
          </div>
        )}

        <div className="flex-1 flex">
          {/* Main chat area */}
          <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Welcome message when no conversation exists */}
              {messages.length === 0 && (
                <div className="text-center text-gray-500 mt-20">
                  <p className="text-lg font-medium">
                    Welcome to AI Research Agent
                  </p>
                  <p className="text-sm mt-2">
                    Add documents to the knowledge base, then ask questions.
                  </p>
                </div>
              )}
              {/* Render each message as a chat bubble */}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === "user"
                      ? "flex justify-end"
                      : "flex justify-start"
                  }
                >
                  <div
                    className={
                      msg.role === "user"
                        ? "bg-indigo-600 text-white rounded-lg px-4 py-2 max-w-lg"
                        : "bg-white border rounded-lg px-4 py-2 max-w-lg shadow-sm"
                    }
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
              {/* Loading indicator while agent processes */}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border rounded-lg px-4 py-2 shadow-sm">
                    <p className="text-sm text-gray-500 animate-pulse">
                      Agent is thinking...
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Chat input form */}
            <form
              onSubmit={handleSubmit}
              className="border-t bg-white px-6 py-4"
            >
              <div className="flex gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask the research agent a question..."
                  className="flex-1 px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm disabled:opacity-50"
                >
                  Send
                </button>
              </div>
            </form>
          </div>

          {/* Agent Steps sidebar - shows reasoning pipeline */}
          <div className="w-72 border-l bg-white p-4 hidden lg:block overflow-y-auto">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">
              Agent Steps
            </h2>
            {agentSteps.length === 0 ? (
              <p className="text-xs text-gray-400">
                Ask a question to see agent reasoning
              </p>
            ) : (
              <div className="space-y-2">
                {agentSteps.map((step, i) => (
                  <div
                    key={i}
                    className={`px-3 py-2 rounded-md text-xs font-medium ${getStepBadge(step)}`}
                  >
                    {getStepLabel(step)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
