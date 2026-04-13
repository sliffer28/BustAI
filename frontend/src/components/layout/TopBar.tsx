import type { ModelOption, User } from "../../types";
import { useTheme } from "../../contexts/ThemeContext";
import InstallButton from "./InstallButton";

interface TopBarProps {
  currentUser: User;
  models: ModelOption[];
  selectedModel: string;
  onOpenSidebar: () => void;
  onSelectModel: (modelName: string) => void;
  onLogout: () => void;
  onGoAdmin: () => void;
}

export default function TopBar({
  currentUser,
  models,
  selectedModel,
  onOpenSidebar,
  onSelectModel,
  onLogout,
  onGoAdmin,
}: TopBarProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="panel-surface flex flex-col gap-3 px-4 py-3 sm:px-5">
      <div className="flex w-full items-start justify-between gap-3 sm:items-center">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-2xl border border-slate-200/70 bg-white/70 px-3 py-2 text-sm text-slate-700 md:hidden"
        >
          Menu
        </button>

        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Workspace</p>
          <h2 className="text-lg font-semibold text-ink">Chat console</h2>
        </div>
      </div>

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        <InstallButton />

        <button
          type="button"
          onClick={toggleTheme}
          className="themed-control rounded-2xl px-4 py-2 text-sm font-medium"
        >
          {theme === "dark" ? "Light" : "Dark"}
        </button>

        <label className="themed-control flex min-w-0 flex-col gap-1 rounded-2xl px-3 py-2 text-sm sm:min-w-[260px] sm:flex-1">
          <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Model</span>
          <select
            value={selectedModel}
            onChange={(event) => onSelectModel(event.target.value)}
            className="themed-select min-w-0 bg-transparent text-sm font-medium text-ink outline-none"
          >
            {models.map((model) => (
              <option key={model.name} value={model.name}>
                {model.name} ({model.provider}{model.is_available ? "" : " offline"})
              </option>
            ))}
          </select>
        </label>

        <div className="themed-control rounded-2xl px-4 py-2 sm:max-w-[220px]">
          <p className="text-sm font-semibold text-ink">{currentUser.name}</p>
          <p className="truncate text-xs text-slate-500">{currentUser.email}</p>
        </div>

        {currentUser.role === "admin" ? (
          <button
            type="button"
            onClick={onGoAdmin}
            className="themed-admin-button rounded-2xl px-4 py-2 text-sm font-medium"
          >
            Admin
          </button>
        ) : null}

        <button
          type="button"
          onClick={onLogout}
          className="themed-control rounded-2xl px-4 py-2 text-sm font-medium"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
