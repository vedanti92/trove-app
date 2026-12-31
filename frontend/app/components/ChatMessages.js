import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ChatMessages({ messages, loading, messagesEndRef }) {
  const [copiedMessageId, setCopiedMessageId] = useState(null);

  const copyTimeoutRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(copyTimeoutRef.current);
  }, []);

  async function handleCopy(message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);

      clearTimeout(copyTimeoutRef.current);

      copyTimeoutRef.current = setTimeout(() => {
        setCopiedMessageId(null);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy message:", error);
    }
  }

  return (
    <>
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex ${
            msg.role === "user" ? "justify-end" : "justify-start"
          }`}
        >
          <div className="max-w-[88%] min-w-0">
            <p className="mb-2 text-xs font-medium text-[var(--muted)]">
              {msg.role === "user" ? "You" : "Trove"}
            </p>

            {/* MESSAGE */}
            <div
              className={`rounded-2xl px-5 py-4 text-sm leading-7 ${
                msg.role === "user"
                  ? "rounded-tr-sm bg-[var(--primary)] text-white"
                  : "rounded-tl-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-sm"
              }`}
            >
              <div className="break-words">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h1: ({ ...props }) => (
                      <h1
                        className="mb-3 mt-5 text-xl font-semibold text-[var(--foreground)]"
                        {...props}
                      />
                    ),
                    h2: ({ ...props }) => (
                      <h2
                        className="mb-3 mt-5 text-lg font-semibold text-[var(--foreground)]"
                        {...props}
                      />
                    ),
                    h3: ({ ...props }) => (
                      <h3
                        className="mb-2 mt-4 text-base font-semibold text-[var(--foreground)]"
                        {...props}
                      />
                    ),
                    p: ({ ...props }) => (
                      <p className="mb-3 last:mb-0 leading-7" {...props} />
                    ),
                    ul: ({ ...props }) => (
                      <ul
                        className="mb-3 ml-5 list-disc space-y-1"
                        {...props}
                      />
                    ),
                    ol: ({ ...props }) => (
                      <ol
                        className="mb-3 ml-5 list-decimal space-y-1"
                        {...props}
                      />
                    ),
                    li: ({ ...props }) => <li className="pl-1" {...props} />,
                    strong: ({ ...props }) => (
                      <strong
                        className="font-semibold text-[var(--foreground)]"
                        {...props}
                      />
                    ),
                    blockquote: ({ ...props }) => (
                      <blockquote
                        className="my-3 border-l-4 border-[var(--primary)] pl-4 italic text-[var(--muted)]"
                        {...props}
                      />
                    ),

                    code: ({ className, children, ...props }) => (
                      <code
                        className={`rounded bg-[var(--primary-light)] px-1.5 py-0.5 font-mono text-xs text-[var(--primary)] ${className || ""}`}
                        {...props}
                      >
                        {children}
                      </code>
                    ),
                    pre: ({ ...props }) => (
                      <pre
                        className="my-3 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 [&_code]:block [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[var(--foreground)] [&_code]:leading-6"
                        {...props}
                      />
                    ),

                    table: ({ ...props }) => (
                      <div className="my-4 overflow-x-auto rounded-xl border border-[var(--border)]">
                        <table
                          className="w-full text-left text-xs"
                          {...props}
                        />
                      </div>
                    ),
                    th: ({ ...props }) => (
                      <th
                        className="border-b border-[var(--border)] bg-[var(--primary-light)] px-3 py-2 font-semibold text-inherit"
                        {...props}
                      />
                    ),
                    td: ({ ...props }) => (
                      <td
                        className="border-b border-[var(--border)] px-3 py-2"
                        {...props}
                      />
                    ),
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>

            {/* SOURCES */}
            {msg.role === "assistant" && msg.sources?.length > 0 && (
              <div className="mt-4 border-t border-[var(--border)] pt-3">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--primary)]">
                  <Icon name="book-open" size={15} />
                  Sources ({msg.sources.length})
                </div>

                <div className="space-y-2">
                  {msg.sources.map((source, index) => (
                    <div
                      key={source.document_id || index}
                      className="flex items-start gap-2.5 rounded-lg bg-[var(--primary-light)] px-3 py-2.5"
                    >
                      <Icon
                        name="file"
                        size={16}
                        className="text-[var(--muted)]"
                      />

                      <div className="min-w-0">
                        <p className="break-all text-xs font-medium text-[var(--foreground)]">
                          {source.source}
                        </p>

                        <p className="mt-1 text-[11px] text-[var(--muted)]">
                          Pages: {source.pages.join(", ")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* COPY RESPONSE */}
            {msg.role === "assistant" && (
              <button
                onClick={() => handleCopy(msg)}
                className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--primary)]"
              >
                <Icon name="copy" size={14} />
                {copiedMessageId === msg.id ? "Copied!" : "Copy Response"}
              </button>
            )}
          </div>
        </div>
      ))}

      {/* LOADING INDICATOR */}
      {loading && (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-light)] text-[var(--primary)]">
            <Icon name="sparkles" size={17} />
          </div>

          <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
            <span className="text-sm text-[var(--muted)]">
              Trove is researching
            </span>

            <div className="flex items-center gap-1">
              <span className="h-1 w-1 animate-bounce rounded-full bg-[var(--primary)]" />
              <span className="h-1 w-1 animate-bounce rounded-full bg-[var(--primary)] [animation-delay:150ms]" />
              <span className="h-1 w-1 animate-bounce rounded-full bg-[var(--primary)] [animation-delay:300ms]" />
            </div>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </>
  );
}
