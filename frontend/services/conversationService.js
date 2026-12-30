import { apiRequest } from "./api";

// Fetch all conversations
export async function getConversations(token) {
  return apiRequest("/conversations", {}, token);
}

// Create a new conversation
export async function createConversation(token, title = "New Chat") {
  return apiRequest(
    "/conversations",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title }),
    },
    token,
  );
}

// Fetch messages belonging to a conversation
export async function getConversationMessages(conversationId, token) {
  return apiRequest(`/conversations/${conversationId}/messages`, {}, token);
}

// Rename a conversation
export async function renameConversation(conversationId, title, token) {
  return apiRequest(
    `/conversations/${conversationId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title }),
    },
    token,
  );
}

// Delete a conversation
export async function deleteConversation(conversationId, token) {
  return apiRequest(
    `/conversations/${conversationId}`,
    {
      method: "DELETE",
    },
    token,
  );
}
