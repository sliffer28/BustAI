from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.deps import get_current_admin, get_db
from app.models import Chat, Message, User, UserRole
from app.schemas import AdminChatDetail, AdminChatSummary, AdminStats, ChatUpdate, ModelUsage, UserRead, UserUpdate


router = APIRouter(prefix="/admin", tags=["admin"])


def _admin_chat_summary(chat: Chat) -> AdminChatSummary:
    return AdminChatSummary(
        id=chat.id,
        title=chat.title,
        user_id=chat.user.id,
        user_name=chat.user.name,
        user_email=chat.user.email,
        selected_model=chat.selected_model,
        created_at=chat.created_at,
        updated_at=chat.updated_at,
        message_count=len(chat.messages),
    )


@router.get("/stats", response_model=AdminStats)
def get_admin_stats(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> AdminStats:
    del current_admin

    model_usage_rows = db.execute(
        select(Message.model_name, func.count(Message.id))
        .where(Message.model_name.is_not(None))
        .group_by(Message.model_name)
        .order_by(func.count(Message.id).desc())
    ).all()

    return AdminStats(
        total_users=db.scalar(select(func.count(User.id))) or 0,
        admin_users=db.scalar(select(func.count(User.id)).where(User.role == UserRole.admin)) or 0,
        total_chats=db.scalar(select(func.count(Chat.id))) or 0,
        total_messages=db.scalar(select(func.count(Message.id))) or 0,
        model_usage=[
            ModelUsage(model_name=model_name or "unknown", message_count=message_count)
            for model_name, message_count in model_usage_rows
        ],
    )


@router.get("/users", response_model=list[UserRead])
def list_users(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> list[UserRead]:
    del current_admin
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return [UserRead.model_validate(user) for user in users]


@router.patch("/users/{user_id}", response_model=UserRead)
def update_user(
    user_id: str,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> UserRead:
    user = db.scalar(select(User).where(User.id == user_id))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    if payload.name is not None:
        user.name = payload.name.strip()

    if payload.role is not None and user.id == current_admin.id and payload.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You cannot remove your own admin role while logged in.",
        )

    if payload.role is not None:
        user.role = payload.role

    db.add(user)
    db.commit()
    db.refresh(user)
    return UserRead.model_validate(user)


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> Response:
    user = db.scalar(select(User).where(User.id == user_id))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user.id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot delete the account you are currently using.",
        )

    db.delete(user)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/chats", response_model=list[AdminChatSummary])
def list_all_chats(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> list[AdminChatSummary]:
    del current_admin
    chats = db.scalars(
        select(Chat)
        .options(selectinload(Chat.user), selectinload(Chat.messages))
        .order_by(Chat.updated_at.desc())
    ).all()
    return [_admin_chat_summary(chat) for chat in chats]


@router.get("/chats/{chat_id}", response_model=AdminChatDetail)
def get_chat_detail(
    chat_id: str,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> AdminChatDetail:
    del current_admin
    chat = db.scalar(
        select(Chat)
        .options(selectinload(Chat.user), selectinload(Chat.messages))
        .where(Chat.id == chat_id)
    )
    if not chat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat not found.")

    summary = _admin_chat_summary(chat)
    return AdminChatDetail(**summary.model_dump(), messages=chat.messages)


@router.patch("/chats/{chat_id}", response_model=AdminChatSummary)
def update_chat_as_admin(
    chat_id: str,
    payload: ChatUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> AdminChatSummary:
    del current_admin
    chat = db.scalar(
        select(Chat)
        .options(selectinload(Chat.user), selectinload(Chat.messages))
        .where(Chat.id == chat_id)
    )
    if not chat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat not found.")

    if payload.title is not None:
        chat.title = payload.title.strip()
    if payload.selected_model is not None:
        chat.selected_model = payload.selected_model.strip()

    db.add(chat)
    db.commit()
    db.refresh(chat)
    return _admin_chat_summary(chat)


@router.delete("/chats/{chat_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chat_as_admin(
    chat_id: str,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
) -> Response:
    del current_admin
    chat = db.scalar(select(Chat).where(Chat.id == chat_id))
    if not chat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat not found.")

    db.delete(chat)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
