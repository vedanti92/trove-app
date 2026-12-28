import { useState } from "react";
import Icon from "./Icon";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ChatMessages({ messages, loading, messagesEndRef }) {
  const [copiedMessageId, setCopiedMessageId] = useState(null);

  async function handleCopy(message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);

      setTimeout(() => {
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
          {msg.role === "assistant" && (
            <div className="mr-3 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eae6f5] text-[#7966c8]">
              <Icon name="sparkles" size={17} />
            </div>
          )}

          <div className="max-w-[88%]">
            <p className="mb-2 text-xs font-medium text-[#898696]">
              {msg.role === "user" ? "You" : "Trove"}
            </p>

            <div
              className={`rounded-2xl px-5 py-4 text-sm leading-7 ${
                msg.role === "user"
                  ? "rounded-tr-sm bg-[#7966c8] text-white"
                  : "rounded-tl-sm border border-[#e9e6ed] bg-white text-[#454052] shadow-sm"
              }`}
            >
              <div className="break-words">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h1: ({ ...props }) => (
                      <h1
                        className="mb-3 mt-5 text-xl font-semibold text-[#302d3b]"
                        {...props}
                      />
                    ),
                    h2: ({ ...props }) => (
                      <h2
                        className="mb-3 mt-5 text-lg font-semibold text-[#302d3b]"
                        {...props}
                      />
                    ),
                    h3: ({ ...props }) => (
                      <h3
                        className="mb-2 mt-4 text-base font-semibold text-[#302d3b]"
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
                        className="font-semibold text-[#302d3b]"
                        {...props}
                      />
                    ),
                    blockquote: ({ ...props }) => (
                      <blockquote
                        className="my-3 border-l-4 border-[#c9bce9] pl-4 italic text-[#777184]"
                        {...props}
                      />
                    ),
                    code: ({ inline, ...props }) =>
                      inline ? (
                        <code
                          className="rounded bg-[#f0edf7] px-1.5 py-0.5 font-mono text-xs text-[#6855b8]"
                          {...props}
                        />
                      ) : (
                        <code
                          className="block overflow-x-auto rounded-xl bg-[#f5f3f8] p-4 font-mono text-xs leading-6 text-[#454052]"
                          {...props}
                        />
                      ),
                    pre: ({ ...props }) => (
                      <pre
                        className="my-3 overflow-x-auto rounded-xl"
                        {...props}
                      />
                    ),
                    table: ({ ...props }) => (
                      <div className="my-4 overflow-x-auto rounded-xl border border-[#e9e6ed]">
                        <table
                          className="w-full text-left text-xs"
                          {...props}
                        />
                      </div>
                    ),
                    th: ({ ...props }) => (
                      <th
                        className="border-b border-[#e9e6ed] bg-[#f7f5fa] px-3 py-2 font-semibold text-[#393645]"
                        {...props}
                      />
                    ),
                    td: ({ ...props }) => (
                      <td
                        className="border-b border-[#e9e6ed] px-3 py-2"
                        {...props}
                      />
                    ),
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
            {msg.role === "assistant" && (
              <button
                onClick={() => handleCopy(msg)}
                className="mt-2 flex items-center gap-1.5 text-xs text-[#9386bd] transition hover:text-[#6855b8]"
              >
                <Icon name="copy" size={14} />
                {copiedMessageId === msg.id ? "Copied!" : "Copy Response"}
              </button>
            )}
          </div>
        </div>
      ))}

      {loading && (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eae6f5] text-[#7966c8]">
            <Icon name="sparkles" size={17} />
          </div>

          <p className="animate-pulse text-sm text-[#898696]">
            Trove is researching...
          </p>
        </div>
      )}

      <div ref={messagesEndRef} />
    </>
  );
}
