import type { AdminStats } from "../../types";

interface StatsCardsProps {
  stats: AdminStats | null;
}

const cards = [
  { key: "total_users", label: "Users" },
  { key: "admin_users", label: "Admins" },
  { key: "total_chats", label: "Chats" },
  { key: "total_messages", label: "Messages" },
] as const;

export default function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {cards.map((card) => (
        <article key={card.key} className="panel-surface p-4 sm:p-5">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-400">{card.label}</p>
          <p className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">
            {stats ? stats[card.key].toLocaleString() : "-"}
          </p>
        </article>
      ))}
    </div>
  );
}
