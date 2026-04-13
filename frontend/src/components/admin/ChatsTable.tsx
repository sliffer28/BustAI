import type { AdminChatSummary } from "../../types";

interface ChatsTableProps {
  chats: AdminChatSummary[];
  selectedChatId: string | null;
  onDelete: (chatId: string) => void;
  onRename: (chat: AdminChatSummary) => void;
  onSelect: (chatId: string) => void;
}

export default function ChatsTable({
  chats,
  selectedChatId,
  onDelete,
  onRename,
  onSelect,
}: ChatsTableProps) {
  return (
    <section className="panel-surface overflow-hidden">
      <div className="border-b border-slate-200/70 px-5 py-4">
        <h3 className="text-lg font-semibold text-ink">Conversations</h3>
      </div>

      <div className="space-y-3 p-4 md:hidden">
        {chats.map((chat) => (
          <article
            key={chat.id}
            className={`rounded-2xl border p-4 transition ${
              selectedChatId === chat.id ? "border-lagoon/30 bg-lagoon/5" : "border-slate-200/70 bg-slate-50/70"
            }`}
          >
            <button type="button" onClick={() => onSelect(chat.id)} className="block w-full text-left">
              <p className="font-medium text-ink">{chat.title}</p>
              <p className="mt-1 break-all text-sm text-slate-600">{chat.user_email}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                <span>{chat.selected_model ?? "-"}</span>
                <span>{chat.message_count} messages</span>
              </div>
            </button>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onRename(chat);
                }}
                className="rounded-full border border-slate-200 px-3 py-2 text-xs text-slate-700"
              >
                Rename
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete(chat.id);
                }}
                className="rounded-full border border-rose-200 px-3 py-2 text-xs text-rose-600"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/80 text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Title</th>
              <th className="px-5 py-3 font-medium">Owner</th>
              <th className="px-5 py-3 font-medium">Model</th>
              <th className="px-5 py-3 font-medium">Count</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>

          <tbody>
            {chats.map((chat) => (
              <tr
                key={chat.id}
                className={`border-t border-slate-100 transition ${
                  selectedChatId === chat.id ? "bg-lagoon/5" : "hover:bg-slate-50/90"
                }`}
              >
                <td className="px-5 py-3">
                  <button
                    type="button"
                    onClick={() => onSelect(chat.id)}
                    className="text-left font-medium text-ink"
                  >
                    {chat.title}
                  </button>
                </td>
                <td className="px-5 py-3 text-slate-600">{chat.user_email}</td>
                <td className="px-5 py-3 text-slate-600">{chat.selected_model ?? "-"}</td>
                <td className="px-5 py-3 text-slate-600">{chat.message_count}</td>
                <td className="px-5 py-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onRename(chat);
                      }}
                      className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-700"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete(chat.id);
                      }}
                      className="rounded-full border border-rose-200 px-3 py-1 text-xs text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
