import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";

import { ApiError } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";

type AuthMode = "login" | "register";

export default function AuthPage() {
  const { token, login, register, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (token) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        return;
      }

      setError("Unable to complete authentication right now.");
    }
  }

  return (
    <main className="min-h-screen px-3 py-4 sm:px-4 sm:py-6 md:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl gap-4 sm:gap-6 md:min-h-[calc(100vh-3rem)] lg:grid-cols-[1.1fr_0.9fr]">
        <section className="sidebar-surface relative overflow-hidden rounded-[28px] border border-white/10 p-6 text-white shadow-2xl sm:rounded-[32px] sm:p-8">
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-lagoon/35 to-transparent" />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-white/60">BustAI</p>
              <h1 className="mt-4 max-w-xl text-3xl font-semibold leading-tight sm:mt-5 sm:text-4xl lg:text-5xl">
                A private ChatGPT-style workspace for your own local models.
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-7 text-white/70 sm:mt-6 sm:text-base sm:leading-8">
                FastAPI handles auth, SQLite persists conversations, and the frontend streams replies from Ollama
                without leaving your machine.
              </p>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                { label: "SQLite", copy: "Persistent local chat history per account." },
                { label: "RBAC", copy: "Admins can audit users, chats, and model usage." },
                { label: "Streaming", copy: "Typewriter-style responses from Ollama models." },
              ].map((item) => (
                <article key={item.label} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                  <p className="text-sm font-semibold">{item.label}</p>
                  <p className="mt-2 text-sm leading-6 text-white/70">{item.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="panel-surface flex items-center justify-center p-5 sm:p-6 md:p-10">
          <div className="w-full max-w-md">
            <div className="mb-6 flex justify-end">
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-2xl border border-slate-200/70 bg-white/70 px-4 py-2 text-sm font-medium text-slate-700"
              >
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
            </div>

            <div className="mb-8 flex rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition ${
                  mode === "login" ? "bg-white text-ink shadow-sm" : "text-slate-500"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition ${
                  mode === "register" ? "bg-white text-ink shadow-sm" : "text-slate-500"
                }`}
              >
                Register
              </button>
            </div>

            <div className="mb-6">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Welcome</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink sm:text-3xl">
                {mode === "login" ? "Sign in to your workspace" : "Create your local account"}
              </h2>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {mode === "register" ? (
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-600">Name</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-lagoon/40"
                    placeholder="Jane Developer"
                    required
                  />
                </label>
              ) : null}

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-600">Email</span>
                <input
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  type="email"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-lagoon/40"
                  placeholder="admin@bustyai.dev"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-600">Password</span>
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type="password"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-lagoon/40"
                  placeholder="At least 8 characters"
                  required
                />
              </label>

              {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-2xl bg-gradient-to-r from-lagoon to-emerald-500 px-4 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
              >
                {isLoading ? "Working..." : mode === "login" ? "Login" : "Create account"}
              </button>
            </form>

            <p className="mt-5 text-sm leading-6 text-slate-500">
              The backend seeds an admin user from the values in `backend/.env`. Update them before using this outside
              your machine.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
