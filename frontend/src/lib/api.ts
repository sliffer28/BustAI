import type {
  AdminChatDetail,
  AdminChatSummary,
  AdminStats,
  AuthResponse,
  ChatDetail,
  ChatSummary,
  ModelOption,
  User,
  UserRole,
} from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api";
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function resolveAssetUrl(path: string) {
  if (/^(https?:|blob:|data:)/i.test(path)) {
    return path;
  }

  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

function normalizeErrorDetail(detail: unknown): string {
  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (item && typeof item === "object") {
          const record = item as Record<string, unknown>;
          const location = Array.isArray(record.loc) ? record.loc.join(".") : null;
          const message = typeof record.msg === "string" ? record.msg : null;

          if (location && message) {
            return `${location}: ${message}`;
          }

          if (message) {
            return message;
          }
        }

        return null;
      })
      .filter((value): value is string => Boolean(value));

    return messages.length > 0 ? messages.join(" | ") : "Request failed.";
  }

  if (detail && typeof detail === "object") {
    const record = detail as Record<string, unknown>;
    if (typeof record.message === "string") {
      return record.message;
    }
  }

  return "Request failed.";
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = "Request failed.";

    try {
      const payload = (await response.json()) as { detail?: unknown };
      detail = normalizeErrorDetail(payload.detail);
    } catch {
      detail = response.statusText || detail;
    }

    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function streamChatResponse(params: {
  chatId: string;
  content: string;
  model: string;
  token: string;
  onChunk: (chunk: string, aggregated: string) => void;
}) {
  const response = await fetch(`${API_BASE_URL}/chats/${params.chatId}/messages/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.token}`,
    },
    body: JSON.stringify({
      content: params.content,
      model: params.model,
    }),
  });

  if (!response.ok || !response.body) {
    let detail = "Unable to stream a response.";
    try {
      const payload = (await response.json()) as { detail?: unknown };
      detail = normalizeErrorDetail(payload.detail);
    } catch {
      detail = response.statusText || detail;
    }
    throw new ApiError(detail, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let aggregated = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }

    const chunk = decoder.decode(value, { stream: true });
    aggregated += chunk;
    params.onChunk(chunk, aggregated);
  }

  return aggregated;
}

export async function streamChatResponseWithAttachments(params: {
  chatId: string;
  content: string;
  model: string;
  files: File[];
  token: string;
  onChunk: (chunk: string, aggregated: string) => void;
}) {
  const formData = new FormData();
  formData.append("content", params.content);
  formData.append("model", params.model);
  params.files.forEach((file) => formData.append("files", file));

  const response = await fetch(`${API_BASE_URL}/chats/${params.chatId}/messages/stream-with-attachments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.token}`,
    },
    body: formData,
  });

  if (!response.ok || !response.body) {
    let detail = "Unable to stream a response.";
    try {
      const payload = (await response.json()) as { detail?: unknown };
      detail = normalizeErrorDetail(payload.detail);
    } catch {
      detail = response.statusText || detail;
    }
    throw new ApiError(detail, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let aggregated = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }

    const chunk = decoder.decode(value, { stream: true });
    aggregated += chunk;
    params.onChunk(chunk, aggregated);
  }

  return aggregated;
}

export const api = {
  login(email: string, password: string) {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },

  register(name: string, email: string, password: string) {
    return request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
  },

  me(token: string) {
    return request<User>("/auth/me", {}, token);
  },

  listModels(token: string) {
    return request<ModelOption[]>("/models", {}, token);
  },

  listChats(token: string) {
    return request<ChatSummary[]>("/chats", {}, token);
  },

  createChat(token: string, payload: { title?: string; selected_model?: string | null }) {
    return request<ChatSummary>(
      "/chats",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  getChat(token: string, chatId: string) {
    return request<ChatDetail>(`/chats/${chatId}`, {}, token);
  },

  updateChat(
    token: string,
    chatId: string,
    payload: { title?: string; selected_model?: string | null },
  ) {
    return request<ChatSummary>(
      `/chats/${chatId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  deleteChat(token: string, chatId: string) {
    return request<void>(
      `/chats/${chatId}`,
      {
        method: "DELETE",
      },
      token,
    );
  },

  getAdminStats(token: string) {
    return request<AdminStats>("/admin/stats", {}, token);
  },

  listUsers(token: string) {
    return request<User[]>("/admin/users", {}, token);
  },

  updateUser(token: string, userId: string, payload: { name?: string; role?: UserRole }) {
    return request<User>(
      `/admin/users/${userId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  deleteUser(token: string, userId: string) {
    return request<void>(
      `/admin/users/${userId}`,
      {
        method: "DELETE",
      },
      token,
    );
  },

  listAdminChats(token: string) {
    return request<AdminChatSummary[]>("/admin/chats", {}, token);
  },

  getAdminChat(token: string, chatId: string) {
    return request<AdminChatDetail>(`/admin/chats/${chatId}`, {}, token);
  },

  updateAdminChat(
    token: string,
    chatId: string,
    payload: { title?: string; selected_model?: string | null },
  ) {
    return request<AdminChatSummary>(
      `/admin/chats/${chatId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  deleteAdminChat(token: string, chatId: string) {
    return request<void>(
      `/admin/chats/${chatId}`,
      {
        method: "DELETE",
      },
      token,
    );
  },
};
