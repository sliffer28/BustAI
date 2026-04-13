import type { User, UserRole } from "../../types";

interface UsersTableProps {
  currentUserId: string;
  users: User[];
  onDelete: (userId: string) => void;
  onRoleChange: (userId: string, role: UserRole) => void;
}

export default function UsersTable({
  currentUserId,
  users,
  onDelete,
  onRoleChange,
}: UsersTableProps) {
  return (
    <section className="panel-surface overflow-hidden">
      <div className="border-b border-slate-200/70 px-5 py-4">
        <h3 className="text-lg font-semibold text-ink">Users</h3>
      </div>

      <div className="space-y-3 p-4 md:hidden">
        {users.map((user) => (
          <article key={user.id} className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-ink">{user.name}</p>
                <p className="mt-1 break-all text-sm text-slate-600">{user.email}</p>
              </div>
              <button
                type="button"
                disabled={user.id === currentUserId}
                onClick={() => onDelete(user.id)}
                className="shrink-0 rounded-full border border-rose-200 px-3 py-1 text-xs text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Delete
              </button>
            </div>
            <div className="mt-4">
              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-slate-400">Role</p>
              <select
                value={user.role}
                onChange={(event) => onRoleChange(user.id, event.target.value as UserRole)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50/80 text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>

          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-slate-100">
                <td className="px-5 py-3 font-medium text-ink">{user.name}</td>
                <td className="px-5 py-3 text-slate-600">{user.email}</td>
                <td className="px-5 py-3">
                  <select
                    value={user.role}
                    onChange={(event) => onRoleChange(user.id, event.target.value as UserRole)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="px-5 py-3">
                  <button
                    type="button"
                    disabled={user.id === currentUserId}
                    onClick={() => onDelete(user.id)}
                    className="rounded-full border border-rose-200 px-3 py-1 text-xs text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
