export type UserRole = "admin" | "user";
export type MessageRole = "system" | "user" | "assistant";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  model_name?: string | null;
  created_at: string;
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  original_filename: string;
  content_type?: string | null;
  size_bytes: number;
  url_path: string;
  created_at: string;
}

export interface ChatSummary {
  id: string;
  title: string;
  selected_model?: string | null;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface ChatDetail extends ChatSummary {
  messages: Message[];
}

export interface ModelOption {
  name: string;
  provider: string;
  is_available: boolean;
  last_seen_at?: string | null;
}

export interface ModelUsage {
  model_name: string;
  message_count: number;
}

export interface AdminStats {
  total_users: number;
  admin_users: number;
  total_chats: number;
  total_messages: number;
  model_usage: ModelUsage[];
}

export interface AdminChatSummary {
  id: string;
  title: string;
  user_id: string;
  user_name: string;
  user_email: string;
  selected_model?: string | null;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface AdminChatDetail extends AdminChatSummary {
  messages: Message[];
}
