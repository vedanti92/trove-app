import Icon from "./Icon";

export default function ChatMessages({ messages, loading, messagesEndRef }) {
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
              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
            </div>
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
