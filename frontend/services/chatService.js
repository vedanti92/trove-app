import { apiRequest } from "./api";

// Send a message to Trove
export async function sendChatMessage(conversationId, message, token) {
  return apiRequest(
    "/chat",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        conversation_id: conversationId,
        message,
      }),
    },
    token,
  );
}
