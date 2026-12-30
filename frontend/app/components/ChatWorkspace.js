import Icon from "./Icon";

export default function ChatWorkspace({ children, theme, toggleTheme }) {
  return (
    <main className="relative flex min-w-0 flex-1 flex-col bg-[var(--background)]">
      {/* TOP RIGHT HEADER */}
      <header className="flex h-[76px] shrink-0 items-center justify-end gap-4 px-8 max-sm:px-5">
        {/* THEME TOGGLE */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          title="Toggle theme"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 transition-colors hover:opacity-75"
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} size={20} />
        </button>

        <span className="rounded-full bg-[var(--primary-light)] px-4 py-2 text-xs font-medium text-[var(--muted)]">
          Research Workspace
        </span>
      </header>

      {/* MAIN CONTENT AREA */}
      <section className="flex min-h-0 flex-1 flex-col bg-[var(--background)]">
        {children}
      </section>
    </main>
  );
}
