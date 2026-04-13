import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ChatInput from "../components/chat/ChatInput";
import ChatThread from "../components/chat/ChatThread";
import Sidebar from "../components/layout/Sidebar";
import TopBar from "../components/layout/TopBar";
import { useAuth } from "../contexts/AuthContext";
import { ApiError, api, streamChatResponse, streamChatResponseWithAttachments } from "../lib/api";
import type { Attachment, ChatDetail, ChatSummary, Message, ModelOption } from "../types";

function makeTempMessage(role: Message["role"], content = "", attachments?: Attachment[]): Message {
  return {
    id: `temp-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role,
    content,
    attachments,
    created_at: new Date().toISOString(),
  };
}

function resolveAvailableModel(
  preferredModel: string | null | undefined,
  availableModels: ModelOption[],
  fallbackModel: string,
) {
  if (preferredModel && availableModels.some((model) => model.name === preferredModel)) {
    return preferredModel;
  }

  return availableModels[0]?.name ?? fallbackModel;
}

export default function ChatPage() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeChat, setActiveChat] = useState<ChatDetail | null>(null);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [selectedModel, setSelectedModel] = useState("deepseek-r1:8b");

  useEffect(() => {
    if (!token) {
      return;
    }

    const authToken = token;
    let isMounted = true;

    async function loadWorkspace() {
      setIsLoading(true);
      setError(null);

      const [modelsResult, chatsResult] = await Promise.allSettled([
        api.listModels(authToken),
        api.listChats(authToken),
      ]);
      const availableModels = modelsResult.status === "fulfilled" ? modelsResult.value : [];
      const fallbackModel = availableModels[0]?.name ?? "deepseek-r1:8b";

      if (!isMounted) {
        return;
      }

      if (modelsResult.status === "fulfilled") {
        setModels(availableModels);
        setSelectedModel(fallbackModel);
      } else {
        setError("Models could not be loaded. Start Ollama to enable inference.");
      }

      if (chatsResult.status === "fulfilled") {
        setChats(chatsResult.value);

        if (chatsResult.value.length > 0) {
          try {
            const detail = await api.getChat(authToken, chatsResult.value[0].id);
            if (isMounted) {
              setActiveChat(detail);
              setSelectedModel(resolveAvailableModel(detail.selected_model, availableModels, fallbackModel));
            }
          } catch {
            if (isMounted) {
              setError("The chat list loaded, but the first thread could not be opened.");
            }
          }
        } else {
          setActiveChat(null);
        }
      } else {
        setError("Chats could not be loaded.");
      }

      if (isMounted) {
        setIsLoading(false);
      }
    }

    void loadWorkspace();
    return () => {
      isMounted = false;
    };
  }, [token]);

  if (!token || !user) {
    return null;
  }

  const authToken = token;
  const currentUser = user;

  async function openChat(chatId: string) {
    try {
      const detail = await api.getChat(authToken, chatId);
      setActiveChat(detail);
      setSelectedModel(resolveAvailableModel(detail.selected_model, models, selectedModel));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        return;
      }
      setError("Unable to open this conversation.");
    }
  }

  async function refreshChats(preferredChatId?: string | null) {
    try {
      const nextChats = await api.listChats(authToken);
      setChats(nextChats);

      const targetId = preferredChatId ?? activeChat?.id;
      if (targetId) {
        const exists = nextChats.find((chat) => chat.id === targetId);
        if (exists) {
          const detail = await api.getChat(authToken, targetId);
          setActiveChat(detail);
          setSelectedModel(resolveAvailableModel(detail.selected_model, models, selectedModel));
          return;
        }
      }

      if (nextChats[0]) {
        const detail = await api.getChat(authToken, nextChats[0].id);
        setActiveChat(detail);
        setSelectedModel(resolveAvailableModel(detail.selected_model, models, selectedModel));
      } else {
        setActiveChat(null);
      }
    } catch {
      setError("Unable to refresh your chat list.");
    }
  }

  async function handleCreateChat() {
    try {
      const chat = await api.createChat(authToken, { selected_model: selectedModel });
      setChats((previous) => [chat, ...previous]);
      setActiveChat({ ...chat, messages: [] });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        return;
      }

      setError("Unable to create a new chat.");
    }
  }

  async function handleRenameChat(chat: ChatSummary) {
    const nextTitle = window.prompt("Rename this chat", chat.title)?.trim();
    if (!nextTitle) {
      return;
    }

    try {
      const updated = await api.updateChat(authToken, chat.id, { title: nextTitle });
      setChats((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      if (activeChat?.id === updated.id) {
        setActiveChat({ ...activeChat, title: updated.title, updated_at: updated.updated_at });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to rename that chat.");
      }
    }
  }

  async function handleDeleteChat(chat: ChatSummary) {
    try {
      setError(null);
      await api.deleteChat(authToken, chat.id);

      setChats((previous) => previous.filter((item) => item.id !== chat.id));

      if (activeChat?.id === chat.id) {
        setActiveChat(null);
      }

      await refreshChats(activeChat?.id === chat.id ? null : activeChat?.id);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to delete that chat.");
      }
    }
  }

  async function handleDeleteChatAndCloseSidebar(chat: ChatSummary) {
    await handleDeleteChat(chat);
    setSidebarOpen(false);
  }

  async function handleModelChange(modelName: string) {
    setSelectedModel(modelName);

    if (!activeChat) {
      return;
    }

    try {
      const updated = await api.updateChat(authToken, activeChat.id, { selected_model: modelName });
      setChats((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
      setActiveChat({ ...activeChat, selected_model: modelName });
    } catch {
      setError("Unable to update the selected model for this chat.");
    }
  }

  async function handleSend(content: string, files: File[]) {
    setError(null);
    setIsStreaming(true);

    try {
      let currentChat = activeChat;

      if (!currentChat) {
        const created = await api.createChat(authToken, { selected_model: selectedModel });
        currentChat = { ...created, messages: [] };
        setChats((previous) => [created, ...previous]);
        setActiveChat(currentChat);
      }

      const optimisticAttachments: Attachment[] = files.map((file, index) => ({
        id: `temp-attachment-${Date.now()}-${index}`,
        original_filename: file.name,
        content_type: file.type || null,
        size_bytes: file.size,
        url_path: URL.createObjectURL(file),
        created_at: new Date().toISOString(),
      }));
      const optimisticUser = makeTempMessage("user", content, optimisticAttachments);
      const optimisticAssistant = {
        ...makeTempMessage("assistant", ""),
        model_name: selectedModel,
      };

      // Optimistically paint both sides of the exchange while the backend streams the real reply.
      setActiveChat((previous) =>
        previous && previous.id === currentChat?.id
          ? { ...previous, messages: [...previous.messages, optimisticUser, optimisticAssistant] }
          : previous,
      );

      const handleChunk = (_chunk: string, aggregated: string) => {
        setActiveChat((previous) =>
          previous && previous.id === currentChat?.id
            ? {
                ...previous,
                messages: previous.messages.map((message) =>
                  message.id === optimisticAssistant.id
                    ? { ...message, content: aggregated, model_name: selectedModel }
                    : message,
                ),
              }
            : previous,
        );
      };

      if (files.length > 0) {
        await streamChatResponseWithAttachments({
          chatId: currentChat.id,
          content,
          model: selectedModel,
          files,
          token: authToken,
          onChunk: handleChunk,
        });
      } else {
        await streamChatResponse({
          chatId: currentChat.id,
          content,
          model: selectedModel,
          token: authToken,
          onChunk: handleChunk,
        });
      }

      await refreshChats(currentChat.id);
      optimisticAttachments.forEach((attachment) => {
        if (attachment.url_path.startsWith("blob:")) {
          URL.revokeObjectURL(attachment.url_path);
        }
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to stream a response from the local model.");
      }
      await refreshChats(activeChat?.id);
    } finally {
      setIsStreaming(false);
    }
  }

  const effectiveModels =
    models.length > 0 ? models : [{ name: selectedModel, provider: "ollama", is_available: false }];

  return (
    <main className="min-h-screen p-3 sm:p-4 md:flex md:gap-4">
      <Sidebar
        chats={chats}
        activeChatId={activeChat?.id ?? null}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onCreate={() => {
          void handleCreateChat();
          setSidebarOpen(false);
        }}
        onDelete={(chat) => void handleDeleteChatAndCloseSidebar(chat)}
        onRename={(chat) => void handleRenameChat(chat)}
        onSelect={(chatId) => void openChat(chatId)}
      />

      <section className="flex min-h-[calc(100vh-1.5rem)] flex-1 flex-col gap-3 sm:gap-4 md:min-h-[calc(100vh-2rem)] md:overflow-hidden">
        <TopBar
          currentUser={currentUser}
          models={effectiveModels}
          selectedModel={selectedModel}
          onOpenSidebar={() => setSidebarOpen(true)}
          onSelectModel={(modelName) => void handleModelChange(modelName)}
          onLogout={() => {
            logout();
            navigate("/login");
          }}
          onGoAdmin={() => navigate("/admin")}
        />

        {error ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </div>
        ) : null}

        {isLoading ? (
          <section className="panel-surface flex flex-1 items-center justify-center p-8">
            <div className="rounded-full bg-lagoon/10 px-5 py-3 text-sm text-lagoon">Loading your workspace...</div>
          </section>
        ) : (
          <>
            <ChatThread isStreaming={isStreaming} messages={activeChat?.messages ?? []} />
            <ChatInput disabled={!selectedModel} isStreaming={isStreaming} onSend={handleSend} />
          </>
        )}
      </section>
    </main>
  );
}
