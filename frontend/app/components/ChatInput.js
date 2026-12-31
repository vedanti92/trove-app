import Icon from "./Icon";

export default function ChatInput({
  input,
  setInput,
  handleSubmit,
  loading,
  uploading,
  fileInputRef,
  placeholder,
  uploadMessage,
  showUploadStatus = true,
}) {
  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] shadow-sm focus-within:border-[var(--primary)] focus-within:shadow-md"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form.requestSubmit();
            }
          }}
          placeholder={placeholder}
          rows={2}
          disabled={loading}
          className="w-full resize-none bg-transparent px-4 pt-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)]"
          aria-label="Message"
        />

        <div className="flex items-center justify-between px-3 pb-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Attach PDF"
              title="Upload a PDF"
              className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)] disabled:opacity-50"
            >
              <Icon name="paperclip" size={19} />
            </button>

            {showUploadStatus && (
              <span className="text-xs text-[var(--muted)]">
                {uploading ? "Uploading document..." : ""}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="send" size={16} />
          </button>
        </div>
      </form>

      {showUploadStatus && uploadMessage && (
        <p
          className={`mt-3 text-xs ${
            uploadMessage.includes("is ready to use")
              ? "text-[var(--success)]"
              : uploadMessage.includes("already exists")
                ? "text-amber-500"
                : "text-red-500"
          }`}
        >
          {uploadMessage}
        </p>
      )}
    </>
  );
}
