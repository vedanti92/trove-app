"use client";

import "./globals.css";
import { useState } from "react";
import Head from "next/head";

export default function Home() {
  // Track conversation messages, input field, loading state, and agent reasoning steps
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [agentSteps, setAgentSteps] = useState([]);
  const [showIngest, setShowIngest] = useState(false);
  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");

  // Send the user's message to the backend /chat endpoint
  async function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setAgentSteps([{ type: "start", query: input }]);

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }),
      });

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response },
      ]);
      setAgentSteps(data.agent_steps || []);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error: Could not reach the agent." },
      ]);
    }

    setLoading(false);
  }

  // Send document content to the backend /ingest endpoint
  async function handleIngest(e) {
    e.preventDefault();
    if (!docTitle.trim() || !docContent.trim()) return;

    try {
      const res = await fetch("http://localhost:8000/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: docTitle, content: docContent }),
      });

      const data = await res.json();
      alert(data.message + " (" + data.chunks_created + " chunks)");
      setDocTitle("");
      setDocContent("");
      setShowIngest(false);
    } catch (error) {
      alert("Error ingesting document");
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

        {/* Document ingestion form - only visible when toggled */}
        {showIngest && (
          <div className="bg-white border-b px-6 py-4">
            <form onSubmit={handleIngest} className="space-y-3 max-w-2xl">
              <input
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document title"
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <textarea
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                placeholder="Paste document content here..."
                rows={4}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
              >
                Ingest Document
              </button>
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
              {messages.map((msg, i) => (
                <div
                  key={i}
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
