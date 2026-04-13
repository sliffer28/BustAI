from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models import MessageRole
from app.schemas.attachment import AttachmentRead


class MessageRead(BaseModel):
    id: str
    role: MessageRole
    content: str
    model_name: str | None = None
    created_at: datetime
    attachments: list[AttachmentRead] = []

    model_config = ConfigDict(from_attributes=True)


class ChatCreate(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    selected_model: str | None = Field(default=None, max_length=120)


class ChatUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    selected_model: str | None = Field(default=None, max_length=120)


class ChatSummary(BaseModel):
    id: str
    title: str
    selected_model: str | None = None
    created_at: datetime
    updated_at: datetime
    message_count: int = 0


class ChatDetail(ChatSummary):
    messages: list[MessageRead] = []


class StreamMessageCreate(BaseModel):
    content: str = Field(min_length=1)
    model: str | None = Field(default=None, max_length=120)
