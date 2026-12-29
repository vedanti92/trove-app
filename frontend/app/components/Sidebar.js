import Icon from "./Icon";

export default function Sidebar({
  startNewChat,
  openDocuments,
  loading,
  showDocuments,
  theme,
  toggleTheme,
}) {
  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--sidebar)] px-6 py-6 max-md:w-[230px] max-sm:hidden">
      {/* TROVE BRAND */}
      <div className="mb-10 flex items-center gap-2.5">
        <div className="text-[#7664bd]">
          <Icon name="sparkles" size={23} />
        </div>

        <h1 className="text-[21px] font-semibold tracking-tight text-[var(--foreground)]">
          Trove
        </h1>
      </div>

      {/* NEW CHAT */}
      <button
        onClick={startNewChat}
        disabled={loading}
        className="flex items-center gap-3 rounded-xl bg-[var(--surface)] px-3.5 py-4 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--primary-light)] disabled:opacity-50"
      >
        <Icon name="plus" size={17} />
        New chat
      </button>

      {/* WORKSPACE NAVIGATION */}
      <div className="mt-8">
        <p className="mb-4 text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
          Your workspace
        </p>

        <div className="flex items-center gap-3 py-2.5 text-sm text-[var(--foreground)]">
          <Icon name="message" size={17} />
          Recent chats
        </div>

        <button
          onClick={openDocuments}
          className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm ${
            showDocuments
              ? "bg-[var(--primary-light)] font-medium text-[var(--foreground)]"
              : "text-[var(--muted)] hover:text-[var(--foreground)]"
          }`}
        >
          <Icon name="files" size={17} />
          My documents
        </button>
      </div>

      {/* DIVIDER */}
      <div className="my-6 border-t border-[var(--border)]" />

      {/* ACCOUNT */}
      <div>
        <p className="mb-4 text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
          Account
        </p>

        <div className="flex items-center gap-3 py-2.5 text-sm text-[var(--muted)]">
          <Icon name="user" size={17} />
          Profile
        </div>
      </div>

      {/* BOTTOM SECTION */}
      <div className="mt-auto border-t border-[var(--border)] pt-5">
        {/* THEME TOGGLE */}
        <button
          onClick={toggleTheme}
          className="mb-5 flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm text-[var(--foreground)] hover:bg-[var(--primary-light)]"
        >
          <div className="flex items-center gap-3">
            <Icon name={theme === "light" ? "moon" : "sun"} size={18} />
            {theme === "light" ? "Dark mode" : "Light mode"}
          </div>

          <Icon name="chevron-right" size={16} />
        </button>

        {/* DESCRIPTION */}
        <p className="text-xs leading-5 text-[var(--muted)]">
          Your personal space for research and discovery.
        </p>
      </div>
    </aside>
  );
}
