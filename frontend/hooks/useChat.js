import { useEffect, useState } from "react";
import { createConversation } from "../services/conversationService";
import { sendChatMessage } from "../services/chatService";

export default function useChat(token, onUnauthorized, fetchConversations) {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Clear chat state when the user logs out
  useEffect(() => {
    if (!token) {
      setMessages([]);
      setConversationId(null);
      setInput("");
      setLoading(false);
    }
  }, [token]);

  // Start a new chat
  function startNewChat() {
    if (loading) return;

    setMessages([]);
    setConversationId(null);
    setInput("");
  }

  // Load an existing conversation into the chat
  function setActiveConversation(id, conversationMessages) {
    setConversationId(id);
    setMessages(conversationMessages);
  }

  // Send a message to Trove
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
        const conversationResponse = await createConversation(token);

        const conversationData = await conversationResponse.json();

        if (conversationResponse.status === 401) {
          onUnauthorized();
          return;
        }

        if (!conversationResponse.ok) {
          throw new Error(
            conversationData.detail || "Failed to create conversation.",
          );
        }

        activeConversationId = conversationData.id;
        setConversationId(activeConversationId);

        await fetchConversations();
      }

      // Send the message to Trove
      const response = await sendChatMessage(
        activeConversationId,
        message,
        token,
      );

      const data = await response.json();

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      if (!response.ok) {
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

  return {
    messages,
    setMessages,
    conversationId,
    setConversationId,
    input,
    setInput,
    loading,
    handleSubmit,
    startNewChat,
    setActiveConversation,
  };
}
