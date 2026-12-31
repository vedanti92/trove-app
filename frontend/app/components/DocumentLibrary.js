import Icon from "./Icon";

export default function DocumentLibrary({
  documents,
  documentsLoading,
  documentsError,
  fetchDocuments,
  fileInputRef,
  handleDeleteDocument,
  deletingDocumentId,
  deleteMessage,
  uploadMessage,
  uploading,
}) {
  return (
    <div className="flex-1 overflow-y-auto bg-[var(--background)] px-6 py-10 md:px-12">
      <div className="mx-auto max-w-3xl">
        {/* HEADER */}
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--primary)]">
            Your workspace
          </p>

          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
            My Documents
          </h2>

          <p className="mt-3 text-sm text-[var(--muted)]">
            All your uploaded research papers in one place.
          </p>
        </div>

        {/* DOCUMENT COUNT AND ACTIONS */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-[var(--foreground)]">
            {documents.length}{" "}
            {documents.length === 1 ? "document" : "documents"}
          </p>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "+ Upload PDF"}
            </button>

            <button
              type="button"
              onClick={fetchDocuments}
              disabled={documentsLoading}
              className="text-xs font-medium text-[var(--primary)] hover:text-[var(--primary-hover)] disabled:opacity-50"
            >
              {documentsLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* UPLOAD STATUS */}
        {uploadMessage && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 rounded-xl border px-4 py-3 ${
              uploading
                ? "border-[var(--border)] bg-[var(--primary-light)] text-[var(--primary)]"
                : uploadMessage.includes("already exists")
                  ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
                  : uploadMessage.includes("is ready to use")
                    ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300"
                    : "border-red-200 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            }`}
          >
            <p className="text-sm">{uploadMessage}</p>
          </div>
        )}

        {/* DELETE STATUS */}
        {deleteMessage && (
          <div
            role="status"
            aria-live="polite"
            className={`mb-5 rounded-xl border px-4 py-3 ${
              deleteMessage.includes("successfully")
                ? "border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300"
                : "border-red-200 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            }`}
          >
            <p className="text-sm">{deleteMessage}</p>
          </div>
        )}

        {/* LOADING STATE */}
        {documentsLoading && documents.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <p className="text-sm text-[var(--muted)]">
              Loading your documents...
            </p>
          </div>
        ) : documentsError ? (
          /* ERROR STATE */
          <div className="rounded-2xl border border-red-200 bg-[var(--surface)] p-8 text-center dark:border-red-900">
            <p className="text-sm text-red-500">{documentsError}</p>

            <button
              type="button"
              onClick={fetchDocuments}
              className="mt-4 text-sm font-medium text-[var(--primary)]"
            >
              Try again
            </button>
          </div>
        ) : documents.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/70 px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
              <Icon name="files" size={25} />
            </div>

            <h3 className="text-base font-semibold text-[var(--foreground)]">
              No documents yet
            </h3>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Upload a research paper to start building your knowledge base.
            </p>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-6 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--primary-hover)]"
            >
              Upload a PDF
            </button>
          </div>
        ) : (
          /* DOCUMENT LIST */
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.document_id}
                className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm hover:border-[var(--primary)]"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]">
                  <Icon name="file" size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-[var(--foreground)]">
                    {doc.source}
                  </h3>

                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {doc.chunks_count} indexed chunks
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="rounded-full bg-green-100 px-3 py-1 text-[10px] font-medium text-green-700 dark:bg-green-950 dark:text-green-300">
                    Ready to use
                  </span>

                  <button
                    type="button"
                    onClick={() => handleDeleteDocument(doc.document_id)}
                    disabled={deletingDocumentId === doc.document_id}
                    className="rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-950"
                  >
                    {deletingDocumentId === doc.document_id
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
