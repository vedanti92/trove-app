import { useCallback, useEffect, useState } from "react";

import {
  getDocuments,
  uploadDocument,
  deleteDocument,
} from "../services/documentService";

export default function useDocuments(token, onUnauthorized) {
  const [documents, setDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentsError, setDocumentsError] = useState("");

  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const [deletingDocumentId, setDeletingDocumentId] = useState(null);
  const [deleteMessage, setDeleteMessage] = useState("");

  // Fetch uploaded documents
  const fetchDocuments = useCallback(async () => {
    if (!token) {
      setDocuments([]);
      setDocumentsLoading(false);
      setDocumentsError("");
      return;
    }

    setDocumentsLoading(true);
    setDocumentsError("");

    try {
      const response = await getDocuments(token);

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Failed to retrieve documents.");
      }

      setDocuments(data);
    } catch (error) {
      setDocumentsError(error.message || "Could not connect to the server.");
    } finally {
      setDocumentsLoading(false);
    }
  }, [token, onUnauthorized]);

  // Clear document state when the user logs out
  useEffect(() => {
    if (!token) {
      setDocuments([]);
      setDocumentsLoading(false);
      setDocumentsError("");
      setUploading(false);
      setUploadMessage("");
      setDeletingDocumentId(null);
      setDeleteMessage("");
    }
  }, [token]);

  // Automatically dismiss upload notifications
  useEffect(() => {
    if (!uploadMessage || uploading) return;

    const timer = setTimeout(() => {
      setUploadMessage("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [uploadMessage, uploading]);

  // Automatically dismiss deletion notifications
  useEffect(() => {
    if (!deleteMessage) return;

    const timer = setTimeout(() => {
      setDeleteMessage("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [deleteMessage]);

  // Delete a document
  async function handleDeleteDocument(documentId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document? This action cannot be undone.",
    );

    if (!confirmed || deletingDocumentId) return;

    setDeletingDocumentId(documentId);
    setDeleteMessage("");

    try {
      const response = await deleteDocument(documentId, token);

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Failed to delete document.");
      }

      await fetchDocuments();

      setDeleteMessage("Document deleted successfully.");
    } catch (error) {
      setDeleteMessage(error.message || "Could not delete the document.");
    } finally {
      setDeletingDocumentId(null);
    }
  }

  // Upload and ingest a PDF
  async function handleIngest(file, fileInputRef, showDocuments) {
    if (!file || uploading) return;

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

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

    setUploading(true);
    setUploadMessage(`Adding ${file.name}...`);

    try {
      const response = await uploadDocument(file, token);

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Failed to upload PDF.");
      }

      setUploadMessage(`${file.name} is ready to use!`);

      if (showDocuments) {
        await fetchDocuments();
      }
    } catch (error) {
      if (error.message?.includes("already been uploaded")) {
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

  // Clear upload notification
  function clearUploadMessage() {
    setUploadMessage("");
  }

  return {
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
  };
}
