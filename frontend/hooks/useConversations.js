import { useCallback, useEffect, useState } from "react";

import {
  getConversations,
  getConversationMessages,
  renameConversation as renameConversationAPI,
  deleteConversation as deleteConversationAPI,
} from "../services/conversationService";

export default function useConversations(token, onUnauthorized) {
  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);

  // Fetch all conversations
  const fetchConversations = useCallback(async () => {
    if (!token) {
      setConversations([]);
      setConversationsLoading(false);
      return;
    }

    setConversationsLoading(true);

    try {
      const response = await getConversations(token);

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Failed to fetch conversations.");
      }

      setConversations(data);
    } catch (error) {
      console.error("Error fetching conversations:", error);
    } finally {
      setConversationsLoading(false);
    }
  }, [token, onUnauthorized]);

  // Fetch conversations whenever the token changes
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Load messages for a specific conversation
  async function loadConversation(id) {
    try {
      const response = await getConversationMessages(id, token);

      if (response.status === 401) {
        onUnauthorized();
        return null;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Failed to load conversation.");
      }

      return data.map((msg) => ({
        id: msg.id,
        role: msg.role,
        content: msg.content,
      }));
    } catch (error) {
      console.error("Error loading conversation:", error);
      return null;
    }
  }

  // Rename a conversation
  async function handleRenameConversation(id, title) {
    try {
      const response = await renameConversationAPI(id, title, token);

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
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

  // Delete a conversation
  async function handleDeleteConversation(id) {
    try {
      const response = await deleteConversationAPI(id, token);

      if (response.status === 401) {
        onUnauthorized();
        return false;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(data.detail || "Failed to delete conversation.");
      }

      setConversations((prev) =>
        prev.filter((conversation) => conversation.id !== id),
      );

      return true;
    } catch (error) {
      console.error("Error deleting conversation:", error);
      return false;
    }
  }

  return {
    conversations,
    conversationsLoading,
    fetchConversations,
    loadConversation,
    handleRenameConversation,
    handleDeleteConversation,
  };
}
