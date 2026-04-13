from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.core.deps import get_current_user, get_db
from app.models import Attachment, Chat, Message, MessageRole, User, UserRole
from app.schemas import ChatCreate, ChatDetail, ChatSummary, ChatUpdate, StreamMessageCreate
from app.services.attachment_service import build_attachment_context, save_uploads
from app.services.chat_service import (
    build_chat_title,
    format_message_for_model,
    load_chat_messages,
    serialize_chat,
    serialize_message,
)
from app.services.llm.router import list_available_models, stream_chat_with_model


router = APIRouter(prefix="/chats", tags=["chats"])


def _load_chat(db: Session, chat_id: str) -> Chat:
    chat = db.scalar(
        select(Chat)
        .options(
            selectinload(Chat.messages).selectinload(Message.attachments),
            selectinload(Chat.user),
        )
        .where(Chat.id == chat_id)
    )
    if not chat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat not found.")
    return chat


def _authorize_chat_access(chat: Chat, current_user: User) -> None:
    if current_user.role == UserRole.admin:
        return
    if chat.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this chat.",
        )


async def _resolve_model_name(requested_model: str | None) -> str:
    settings = get_settings()

    try:
        available_models = await list_available_models()
    except Exception:
        return requested_model or settings.default_model

    available_names = {model.name for model in available_models}
    if requested_model and requested_model in available_names:
        return requested_model

    if settings.default_model in available_names:
        return settings.default_model

    if available_models:
        return available_models[0].name

    return requested_model or settings.default_model


@router.get("", response_model=list[ChatSummary])
def list_chats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ChatSummary]:
    chats = db.scalars(
        select(Chat)
        .options(selectinload(Chat.messages))
        .where(Chat.user_id == current_user.id)
        .order_by(Chat.updated_at.desc())
    ).all()

    return [ChatSummary(**serialize_chat(chat)) for chat in chats]


@router.post("", response_model=ChatSummary, status_code=status.HTTP_201_CREATED)
def create_chat(
    payload: ChatCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatSummary:
    chat = Chat(
        user_id=current_user.id,
        title=payload.title or "New Chat",
        selected_model=payload.selected_model,
    )
    db.add(chat)
    db.commit()
    db.refresh(chat)
    return ChatSummary(
        id=chat.id,
        title=chat.title,
        selected_model=chat.selected_model,
        created_at=chat.created_at,
        updated_at=chat.updated_at,
        message_count=0,
    )


@router.get("/{chat_id}", response_model=ChatDetail)
def get_chat(
    chat_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatDetail:
    chat = _load_chat(db, chat_id)
    _authorize_chat_access(chat, current_user)

    return ChatDetail(
        **serialize_chat(chat),
        messages=[serialize_message(message) for message in chat.messages],
    )


async def _stream_response_for_chat(
    *,
    chat: Chat,
    content: str,
    selected_model: str,
    db: Session,
    attachments: list[UploadFile] | None = None,
) -> StreamingResponse:
    saved_attachments = await save_uploads(attachments or [])
    attachment_context = build_attachment_context(saved_attachments)

    user_content = content
    prompt_content = content if not attachment_context else f"{content}\n\n{attachment_context}".strip()

    user_message = Message(
        chat_id=chat.id,
        role=MessageRole.user,
        content=user_content,
    )
    db.add(user_message)
    db.flush()

    for attachment in saved_attachments:
        db.add(
            Attachment(
                message_id=user_message.id,
                original_filename=attachment.original_filename,
                stored_filename=attachment.stored_filename,
                content_type=attachment.content_type,
                size_bytes=attachment.size_bytes,
                relative_path=attachment.relative_path,
            )
        )

    if chat.title == "New Chat" or not chat.title.strip():
        chat.title = build_chat_title(content)

    chat.selected_model = selected_model
    chat.updated_at = datetime.now(timezone.utc)
    db.add(chat)
    db.commit()

    history_messages = load_chat_messages(db, chat.id)
    model_messages = [format_message_for_model(message) for message in history_messages[:-1]]
    model_messages.append({"role": user_message.role.value, "content": prompt_content})

    async def text_stream():
        chunks: list[str] = []

        try:
            # Stream chunks directly to the client for a ChatGPT-style typing effect.
            async for chunk in stream_chat_with_model(model=selected_model, messages=model_messages):
                chunks.append(chunk)
                yield chunk
        except Exception as exc:
            fallback = f"\n\n[{str(exc) or 'Model request failed.'}]"
            chunks.append(fallback)
            yield fallback
        finally:
            # Persist the full assistant response after streaming finishes.
            assistant_content = "".join(chunks).strip()
            if assistant_content:
                assistant_message = Message(
                    chat_id=chat.id,
                    role=MessageRole.assistant,
                    content=assistant_content,
                    model_name=selected_model,
                )
                db.add(assistant_message)
                chat.updated_at = datetime.now(timezone.utc)
                db.add(chat)
                db.commit()

    return StreamingResponse(
        text_stream(),
        media_type="text/plain",
        headers={"Cache-Control": "no-cache"},
    )


@router.patch("/{chat_id}", response_model=ChatSummary)
def update_chat(
    chat_id: str,
    payload: ChatUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatSummary:
    chat = _load_chat(db, chat_id)
    _authorize_chat_access(chat, current_user)

    if payload.title is not None:
        chat.title = payload.title.strip()
    if payload.selected_model is not None:
        chat.selected_model = payload.selected_model.strip()

    chat.updated_at = datetime.now(timezone.utc)
    db.add(chat)
    db.commit()
    db.refresh(chat)

    return ChatSummary(**serialize_chat(chat))


@router.delete("/{chat_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chat(
    chat_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    chat = _load_chat(db, chat_id)
    _authorize_chat_access(chat, current_user)
    db.delete(chat)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{chat_id}/messages/stream")
async def stream_chat_response(
    chat_id: str,
    payload: StreamMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StreamingResponse:
    chat = _load_chat(db, chat_id)
    _authorize_chat_access(chat, current_user)

    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Message content is required.")

    selected_model = await _resolve_model_name(payload.model or chat.selected_model)
    return await _stream_response_for_chat(
        chat=chat,
        content=content,
        selected_model=selected_model,
        db=db,
    )


@router.post("/{chat_id}/messages/stream-with-attachments")
async def stream_chat_response_with_attachments(
    chat_id: str,
    content: str = Form(""),
    model: str | None = Form(default=None),
    files: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StreamingResponse:
    chat = _load_chat(db, chat_id)
    _authorize_chat_access(chat, current_user)

    message_content = content.strip()
    if not message_content and not files:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Add a message or at least one file.",
        )

    selected_model = await _resolve_model_name(model or chat.selected_model)
    return await _stream_response_for_chat(
        chat=chat,
        content=message_content or "Please analyze the attached files.",
        selected_model=selected_model,
        db=db,
        attachments=files,
    )
