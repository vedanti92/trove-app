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
        className="rounded-[18px] border border-[#e3e0e9] bg-white shadow-sm transition focus-within:border-[#b8add9] focus-within:shadow-md"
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
          className="w-full resize-none bg-transparent px-4 pt-4 text-sm text-[#393645] outline-none placeholder:text-[#9692a0]"
        />

        <div className="flex items-center justify-between px-3 pb-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              aria-label="Attach PDF"
              title="Upload a PDF"
              className="rounded-lg p-2 text-[#898696] transition hover:bg-[#f3f0f8] hover:text-[#7664bd] disabled:opacity-50"
            >
              <Icon name="paperclip" size={19} />
            </button>

            {showUploadStatus && (
              <span className="text-xs text-[#9995a2]">
                {uploading ? "Uploading document..." : ""}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7966c8] text-white transition hover:bg-[#6855b8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="send" size={16} />
          </button>
        </div>
      </form>

      {showUploadStatus && uploadMessage && (
        <p
          className={`mt-3 text-xs ${
            uploadMessage.includes("is ready to use")
              ? "text-[#438c70]"
              : "text-red-500"
          }`}
        >
          {uploadMessage}
        </p>
      )}
    </>
  );
}
