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
    <div className="flex-1 overflow-y-auto px-6 py-10 md:px-12">
      <div className="mx-auto max-w-3xl">
        {/* HEADER */}
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-wider text-[#9386bd]">
            Your workspace
          </p>

          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#302d3b]">
            My Documents
          </h2>

          <p className="mt-3 text-sm text-[#858194]">
            All your uploaded research papers in one place.
          </p>
        </div>

        {/* DOCUMENT COUNT AND ACTIONS */}
        <div className="mb-5 flex items-center justify-between">
          <p className="text-sm font-medium text-[#51496d]">
            {documents.length}{" "}
            {documents.length === 1 ? "document" : "documents"}
          </p>

          <div className="flex items-center gap-4">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl bg-[#7966c8] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#6855b8] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "+ Upload PDF"}
            </button>

            <button
              onClick={fetchDocuments}
              disabled={documentsLoading}
              className="text-xs font-medium text-[#7966c8] hover:text-[#6855b8] disabled:opacity-50"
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
                ? "border-[#e2dcf0] bg-[#f5f2fb] text-[#6855b8]"
                : uploadMessage.includes("already exists")
                  ? "border-amber-100 bg-amber-50 text-amber-700"
                  : uploadMessage.includes("is ready to use")
                    ? "border-green-100 bg-green-50 text-green-700"
                    : "border-red-100 bg-red-50 text-red-600"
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
                ? "border-green-100 bg-green-50 text-green-700"
                : "border-red-100 bg-red-50 text-red-600"
            }`}
          >
            <p className="text-sm">{deleteMessage}</p>
          </div>
        )}

        {/* LOADING STATE */}
        {documentsLoading && documents.length === 0 ? (
          <div className="rounded-2xl border border-[#e9e6ed] bg-white p-10 text-center">
            <p className="text-sm text-[#858194]">Loading your documents...</p>
          </div>
        ) : documentsError ? (
          /* ERROR STATE */
          <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
            <p className="text-sm text-red-500">{documentsError}</p>

            <button
              onClick={fetchDocuments}
              className="mt-4 text-sm font-medium text-[#7966c8]"
            >
              Try again
            </button>
          </div>
        ) : documents.length === 0 ? (
          /* EMPTY STATE */
          <div className="rounded-2xl border border-dashed border-[#ded8eb] bg-white/70 px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eae5f5] text-[#7966c8]">
              <Icon name="files" size={25} />
            </div>

            <h3 className="text-base font-semibold text-[#393645]">
              No documents yet
            </h3>

            <p className="mt-2 text-sm text-[#898696]">
              Upload a research paper to start building your knowledge base.
            </p>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="mt-6 rounded-xl bg-[#7966c8] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#6855b8]"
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
                className="flex items-center gap-4 rounded-2xl border border-[#e9e6ed] bg-white p-4 shadow-sm transition hover:border-[#d4cbea]"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f0ecfa] text-[#7966c8]">
                  <Icon name="file" size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-[#393645]">
                    {doc.source}
                  </h3>

                  <p className="mt-1 text-xs text-[#898696]">
                    {doc.chunks_count} indexed chunks
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="rounded-full bg-[#edf5ef] px-3 py-1 text-[10px] font-medium text-[#438c70]">
                    Ready to use
                  </span>

                  <button
                    onClick={() => handleDeleteDocument(doc.document_id)}
                    disabled={deletingDocumentId === doc.document_id}
                    className="rounded-lg px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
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
