from datetime import datetime

from pydantic import BaseModel

from app.schemas.chat import MessageRead


class ModelUsage(BaseModel):
    model_name: str
    message_count: int


class AdminStats(BaseModel):
    total_users: int
    admin_users: int
    total_chats: int
    total_messages: int
    model_usage: list[ModelUsage] = []


class AdminChatSummary(BaseModel):
    id: str
    title: str
    user_id: str
    user_name: str
    user_email: str
    selected_model: str | None = None
    created_at: datetime
    updated_at: datetime
    message_count: int = 0


class AdminChatDetail(AdminChatSummary):
    messages: list[MessageRead] = []
