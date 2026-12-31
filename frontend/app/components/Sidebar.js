import Icon from "./Icon";

export default function Sidebar({
  startNewChat,
  openDocuments,
  loading,
  showDocuments,
  theme,
  toggleTheme,
  onLogout,
  conversations,
  conversationsLoading,
  loadConversation,
  conversationId,
  handleRenameConversation,
  handleDeleteConversation,
  mobileOpen,
  onClose,
}) {
  return (
    <>
      {/* MOBILE BACKDROP */}
      {mobileOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 sm:hidden"
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(300px,85vw)] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--sidebar)] px-6 py-6 transition-transform duration-300 ease-in-out sm:static sm:z-auto sm:flex sm:w-[230px] sm:translate-x-0 md:w-[300px] ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* TROVE BRAND */}
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="text-[#7664bd]">
              <Icon name="sparkles" size={23} />
            </div>

            <h1 className="text-[21px] font-semibold tracking-tight text-[var(--foreground)]">
              Trove
            </h1>
          </div>

          {/* MOBILE CLOSE BUTTON */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--primary-light)] sm:hidden"
          >
            <Icon name="x" size={20} />
          </button>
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

          <div className="mt-3">
            <div className="mb-2 flex items-center gap-2 px-2 text-sm font-medium text-[var(--foreground)]">
              <Icon name="message" size={17} />
              Recent chats
            </div>

            <div className="max-h-64 space-y-1 overflow-y-auto">
              {conversationsLoading ? (
                <p className="px-2 py-2 text-xs text-[var(--muted)]">
                  Loading conversations...
                </p>
              ) : conversations.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[var(--muted)]">
                  No recent chats yet.
                </p>
              ) : (
                conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    className={`group flex items-center gap-1 rounded-lg ${
                      !showDocuments && conversationId === conversation.id
                        ? "bg-[var(--primary-light)]"
                        : "hover:bg-[var(--primary-light)]"
                    }`}
                  >
                    <button
                      onClick={() => loadConversation(conversation.id)}
                      className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm text-[var(--foreground)]"
                    >
                      {conversation.title}
                    </button>

                    <div className="flex shrink-0 items-center pr-2">
                      <button
                        onClick={() => {
                          const newTitle = window.prompt(
                            "Enter new conversation title:",
                            conversation.title,
                          );

                          if (newTitle && newTitle.trim()) {
                            handleRenameConversation(
                              conversation.id,
                              newTitle.trim(),
                            );
                          }
                        }}
                        title="Rename conversation"
                        className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
                      >
                        <Icon name="pencil" size={14} />
                      </button>

                      <button
                        onClick={() => {
                          const confirmed = window.confirm(
                            `Delete "${conversation.title}"? This action cannot be undone.`,
                          );

                          if (confirmed) {
                            handleDeleteConversation(conversation.id);
                          }
                        }}
                        title="Delete conversation"
                        className="rounded-md p-1.5 text-[var(--muted)] hover:bg-red-100 hover:text-red-600"
                      >
                        <Icon name="trash-2" size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* DOCUMENT LIBRARY */}
          <button
            onClick={openDocuments}
            className={`mt-2 flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm ${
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

          <button
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm text-[var(--muted)] transition-colors hover:bg-[var(--primary-light)] hover:text-[var(--foreground)]"
          >
            <Icon name="log-out" size={17} />
            Logout
          </button>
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
    </>
  );
}
