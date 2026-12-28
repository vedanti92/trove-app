export default function ChatWorkspace({ children }) {
  return (
    <main className="relative flex min-w-0 flex-1 flex-col">
      {/* TOP RIGHT LABEL */}
      <header className="flex h-[76px] shrink-0 items-center justify-end px-8 max-sm:px-5">
        <span className="rounded-full bg-[#f0eef5] px-4 py-2 text-xs font-medium text-[#716b80]">
          Research workspace
        </span>
      </header>

      {/* MAIN CONTENT AREA */}
      <section className="flex min-h-0 flex-1 flex-col">{children}</section>
    </main>
  );
}
