import Icon from "./Icon";

export default function Sidebar({
  startNewChat,
  openDocuments,
  loading,
  showDocuments,
}) {
  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-r border-[#e2dfeb] bg-[#eae8f2] px-6 py-6 max-md:w-[230px] max-sm:hidden">
      {/* TROVE BRAND */}
      <div className="mb-10 flex items-center gap-2.5">
        <div className="text-[#7664bd]">
          <Icon name="sparkles" size={23} />
        </div>

        <h1 className="text-[21px] font-semibold tracking-tight text-[#302d3b]">
          Trove
        </h1>
      </div>

      {/* NEW CHAT */}
      <button
        onClick={startNewChat}
        disabled={loading}
        className="flex items-center gap-3 rounded-xl bg-white px-3.5 py-4 text-sm font-medium text-[#383543] transition hover:bg-[#f9f8fc] disabled:opacity-50"
      >
        <Icon name="plus" size={17} />
        New chat
      </button>

      {/* WORKSPACE NAVIGATION */}
      <div className="mt-8">
        <p className="mb-4 text-[11px] font-medium uppercase tracking-wide text-[#858194]">
          Your workspace
        </p>

        <div className="flex items-center gap-3 py-2.5 text-sm text-[#393645]">
          <Icon name="message" size={17} />
          Recent chats
        </div>

        <button
          onClick={openDocuments}
          className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm transition ${
            showDocuments
              ? "bg-white/70 font-medium text-[#51496d]"
              : "text-[#777486] hover:text-[#51496d]"
          }`}
        >
          <Icon name="files" size={17} />
          My documents
        </button>
      </div>

      {/* DIVIDER */}
      <div className="my-6 border-t border-[#d8d5e1]" />

      {/* ACCOUNT */}
      <div>
        <p className="mb-4 text-[11px] font-medium uppercase tracking-wide text-[#858194]">
          Account
        </p>

        <div className="flex items-center gap-3 py-2.5 text-sm text-[#777486]">
          <Icon name="user" size={17} />
          Profile
        </div>
      </div>

      {/* BOTTOM DESCRIPTION */}
      <div className="mt-auto border-t border-[#d8d5e1] pt-5">
        <p className="text-xs leading-5 text-[#898696]">
          Your personal space for research and discovery.
        </p>
      </div>
    </aside>
  );
}
