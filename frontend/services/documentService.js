import { apiRequest } from "./api";

// Fetch the user's uploaded documents
export async function getDocuments(token) {
  return apiRequest("/documents", {}, token);
}

// Upload and ingest a PDF
export async function uploadDocument(file, token) {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest(
    "/ingest",
    {
      method: "POST",
      body: formData,
    },
    token,
  );
}

// Delete a document from the knowledge base
export async function deleteDocument(documentId, token) {
  return apiRequest(
    `/documents/${documentId}`,
    {
      method: "DELETE",
    },
    token,
  );
}
