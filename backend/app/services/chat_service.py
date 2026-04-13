from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.models import Attachment, Chat, Message


def build_chat_title(content: str) -> str:
    condensed = " ".join(content.strip().split())
    if not condensed:
        return "New Chat"
    return condensed[:57] + "..." if len(condensed) > 60 else condensed


def serialize_chat(chat: Chat) -> dict:
    return {
        "id": chat.id,
        "title": chat.title,
        "selected_model": chat.selected_model,
        "created_at": chat.created_at,
        "updated_at": chat.updated_at,
        "message_count": len(chat.messages),
    }


def load_chat_messages(db: Session, chat_id: str) -> list[Message]:
    return db.scalars(
        select(Message)
        .options(selectinload(Message.attachments))
        .where(Message.chat_id == chat_id)
        .order_by(Message.created_at.asc())
    ).all()


def serialize_attachment(attachment: Attachment) -> dict:
    settings = get_settings()
    return {
        "id": attachment.id,
        "original_filename": attachment.original_filename,
        "content_type": attachment.content_type,
        "size_bytes": attachment.size_bytes,
        "url_path": f"{settings.uploads_url_prefix}/{attachment.relative_path}",
        "created_at": attachment.created_at,
    }


def serialize_message(message: Message) -> dict:
    return {
        "id": message.id,
        "role": message.role,
        "content": message.content,
        "model_name": message.model_name,
        "created_at": message.created_at,
        "attachments": [serialize_attachment(attachment) for attachment in message.attachments],
    }


def format_message_for_model(message: Message) -> dict[str, str]:
    content = message.content

    if message.attachments:
        content_parts = [content] if content else []
        content_parts.append("Attached files:")
        for attachment in message.attachments:
            content_parts.append(f"- {attachment.original_filename}")
        content = "\n".join(part for part in content_parts if part)

    return {"role": message.role.value, "content": content}
