import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import ChatsTable from "../components/admin/ChatsTable";
import StatsCards from "../components/admin/StatsCards";
import UsersTable from "../components/admin/UsersTable";
import ChatMessageBubble from "../components/chat/ChatMessageBubble";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { ApiError, api } from "../lib/api";
import type { AdminChatDetail, AdminChatSummary, AdminStats, User, UserRole } from "../types";

export default function AdminPage() {
  const { token, user, logout, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [chats, setChats] = useState<AdminChatSummary[]>([]);
  const [selectedChat, setSelectedChat] = useState<AdminChatDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || user?.role !== "admin") {
      return;
    }

    const authToken = token;
    let isMounted = true;

    async function loadDashboard() {
      setIsLoading(true);
      setError(null);

      try {
        const [statsPayload, usersPayload, chatsPayload] = await Promise.all([
          api.getAdminStats(authToken),
          api.listUsers(authToken),
          api.listAdminChats(authToken),
        ]);

        if (!isMounted) {
          return;
        }

        setStats(statsPayload);
        setUsers(usersPayload);
        setChats(chatsPayload);

        if (chatsPayload[0]) {
          const detail = await api.getAdminChat(authToken, chatsPayload[0].id);
          if (isMounted) {
            setSelectedChat(detail);
          }
        } else {
          setSelectedChat(null);
        }
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError("Unable to load the admin dashboard.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadDashboard();
    return () => {
      isMounted = false;
    };
  }, [token, user?.role]);

  if (!token || !user) {
    return null;
  }

  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  const authToken = token;
  const currentUser = user;

  async function reloadDashboard(preferredChatId?: string) {
    try {
      const [statsPayload, usersPayload, chatsPayload] = await Promise.all([
        api.getAdminStats(authToken),
        api.listUsers(authToken),
        api.listAdminChats(authToken),
      ]);

      setStats(statsPayload);
      setUsers(usersPayload);
      setChats(chatsPayload);

      const focusChatId = preferredChatId ?? selectedChat?.id ?? chatsPayload[0]?.id;
      if (focusChatId) {
        const detail = await api.getAdminChat(authToken, focusChatId);
        setSelectedChat(detail);
      } else {
        setSelectedChat(null);
      }
    } catch {
      setError("Unable to refresh the admin dashboard.");
    }
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    try {
      await api.updateUser(authToken, userId, { role });
      await reloadDashboard();
      await refreshUser();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to update that user.");
      }
    }
  }

  async function handleDeleteUser(userId: string) {
    try {
      setError(null);
      await api.deleteUser(authToken, userId);
      setUsers((previous) => previous.filter((entry) => entry.id !== userId));
      await reloadDashboard();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to delete that user.");
      }
    }
  }

  async function handleSelectChat(chatId: string) {
    try {
      const detail = await api.getAdminChat(authToken, chatId);
      setSelectedChat(detail);
    } catch {
      setError("Unable to load that conversation.");
    }
  }

  async function handleRenameChat(chat: AdminChatSummary) {
    const nextTitle = window.prompt("Rename this conversation", chat.title)?.trim();
    if (!nextTitle) {
      return;
    }

    try {
      await api.updateAdminChat(authToken, chat.id, { title: nextTitle });
      await reloadDashboard(chat.id);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to rename that conversation.");
      }
    }
  }

  async function handleDeleteChat(chatId: string) {
    try {
      setError(null);
      await api.deleteAdminChat(authToken, chatId);
      setChats((previous) => previous.filter((chat) => chat.id !== chatId));
      if (selectedChat?.id === chatId) {
        setSelectedChat(null);
      }
      await reloadDashboard();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to delete that conversation.");
      }
    }
  }

  return (
    <main className="min-h-screen p-3 sm:p-4">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <header className="panel-surface flex flex-col gap-4 px-4 py-4 sm:px-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Admin Console</p>
            <h1 className="text-xl font-semibold text-ink sm:text-2xl">Operational visibility for your local AI app</h1>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              {theme === "dark" ? "Light" : "Dark"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Back to chat
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login");
              }}
              className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white"
            >
              Logout
            </button>
          </div>
        </header>

        {error ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </div>
        ) : null}

        <StatsCards stats={stats} />

        {isLoading ? (
          <section className="panel-surface flex items-center justify-center p-10">
            <div className="rounded-full bg-lagoon/10 px-5 py-3 text-sm text-lagoon">Loading dashboard...</div>
          </section>
        ) : (
          <div className="grid gap-4 xl:grid-cols-[1.05fr_1fr]">
            <div className="space-y-4">
              <UsersTable
                currentUserId={currentUser.id}
                users={users}
                onDelete={(userId) => void handleDeleteUser(userId)}
                onRoleChange={(userId, role) => void handleRoleChange(userId, role)}
              />

              <section className="panel-surface p-4 sm:p-5">
                <h3 className="text-lg font-semibold text-ink">Model usage</h3>
                <div className="mt-4 flex flex-wrap gap-3">
                  {(stats?.model_usage ?? []).map((usage) => (
                    <div key={usage.model_name} className="rounded-2xl bg-slate-100 px-4 py-3">
                      <p className="text-sm font-medium text-ink">{usage.model_name}</p>
                      <p className="text-xs text-slate-500">{usage.message_count} assistant replies</p>
                    </div>
                  ))}
                  {(stats?.model_usage ?? []).length === 0 ? (
                    <p className="text-sm text-slate-500">No model usage has been recorded yet.</p>
                  ) : null}
                </div>
              </section>
            </div>

            <div className="space-y-4">
              <ChatsTable
                chats={chats}
                selectedChatId={selectedChat?.id ?? null}
                onDelete={(chatId) => void handleDeleteChat(chatId)}
                onRename={(chat) => void handleRenameChat(chat)}
                onSelect={(chatId) => void handleSelectChat(chatId)}
              />

              <section className="panel-surface p-4 sm:p-5">
                <div className="mb-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Conversation detail</p>
                  <h3 className="mt-2 text-lg font-semibold text-ink">
                    {selectedChat ? selectedChat.title : "Choose a conversation"}
                  </h3>
                  {selectedChat ? (
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedChat.user_email} | {selectedChat.selected_model ?? "No model recorded"}
                    </p>
                  ) : null}
                </div>

                <div className="max-h-[340px] space-y-3 overflow-y-auto sm:max-h-[420px]">
                  {selectedChat?.messages.map((message) => (
                    <ChatMessageBubble key={message.id} message={message} />
                  ))}
                  {!selectedChat ? (
                    <p className="text-sm text-slate-500">Pick a chat from the table to inspect its messages.</p>
                  ) : null}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
