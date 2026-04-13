import type { ChatSummary } from "../../types";

interface SidebarProps {
  chats: ChatSummary[];
  activeChatId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onCreate: () => void;
  onDelete: (chat: ChatSummary) => void;
  onRename: (chat: ChatSummary) => void;
  onSelect: (chatId: string) => void;
}

export default function Sidebar({
  chats,
  activeChatId,
  isOpen,
  onClose,
  onCreate,
  onDelete,
  onRename,
  onSelect,
}: SidebarProps) {
  return (
    <>
      <button
        type="button"
        className={`fixed inset-0 z-30 bg-slate-950/40 transition md:hidden ${
          isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-label="Close sidebar overlay"
      />

      <aside
        className={`sidebar-surface fixed inset-y-3 left-3 z-40 flex w-[min(86vw,320px)] flex-col rounded-[24px] border border-white/10 text-white shadow-2xl transition duration-300 md:static md:inset-auto md:z-0 md:h-[calc(100vh-2rem)] md:w-[300px] md:translate-x-0 md:rounded-[28px] ${
          isOpen ? "translate-x-0" : "-translate-x-[120%]"
        }`}
      >
        <div className="border-b border-white/10 px-4 pb-4 pt-5 sm:px-5">
          <div className="mb-4">
            <p className="text-xs uppercase tracking-[0.3em] text-white/50">BustAI</p>
            <h1 className="mt-2 text-xl font-semibold sm:text-2xl">Local-first chat workspace</h1>
          </div>

          <button
            type="button"
            onClick={onCreate}
            className="w-full rounded-2xl bg-gradient-to-r from-lagoon to-emerald-500 px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95"
          >
            New Chat
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
          {chats.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-4 text-sm text-white/70">
              Start your first conversation and it will live here.
            </div>
          ) : null}

          {chats.map((chat) => {
            const isActive = chat.id === activeChatId;

            return (
              <article
                key={chat.id}
                className={`stagger-fade rounded-2xl border transition ${
                  isActive
                    ? "border-white/25 bg-white/12"
                    : "border-transparent bg-white/5 hover:border-white/10 hover:bg-white/8"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelect(chat.id);
                    onClose();
                  }}
                  className="block w-full rounded-t-2xl px-3 pb-2 pt-3 text-left"
                >
                  <p className="truncate text-sm font-medium">{chat.title}</p>
                  <p className="mt-1 break-words text-xs text-white/55">
                    {chat.message_count} messages
                    {chat.selected_model ? ` | ${chat.selected_model}` : ""}
                  </p>
                </button>

                <div className="flex flex-col gap-2 border-t border-white/10 px-3 py-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onRename(chat);
                    }}
                    className="flex-1 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-white/75 transition hover:border-white/20 hover:bg-white/5 hover:text-white"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDelete(chat);
                    }}
                    className="flex-1 rounded-xl border border-rose-300/25 bg-rose-400/10 px-3 py-2 text-xs font-medium text-rose-100 transition hover:border-rose-300/40 hover:bg-rose-400/15 hover:text-white"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </aside>
    </>
  );
}
