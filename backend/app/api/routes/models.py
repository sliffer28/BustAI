from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models import ModelRegistry, User
from app.schemas import ModelRead
from app.services.llm.router import list_available_models


router = APIRouter(prefix="/models", tags=["models"])


@router.get("", response_model=list[ModelRead])
async def list_models(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ModelRead]:
    del current_user
    try:
        descriptors = await list_available_models()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to reach any configured model provider. Make sure Ollama is running or DeepSeek is configured.",
        ) from exc

    seen_at = datetime.now(timezone.utc)
    existing_models = {
        model.name: model
        for model in db.scalars(select(ModelRegistry)).all()
    }

    for descriptor in descriptors:
        cached = existing_models.get(descriptor.name)
        if cached:
            cached.provider = descriptor.provider
            cached.is_available = descriptor.is_available
            cached.last_seen_at = seen_at
            db.add(cached)
        else:
            db.add(
                ModelRegistry(
                    name=descriptor.name,
                    provider=descriptor.provider,
                    is_available=descriptor.is_available,
                    last_seen_at=seen_at,
                )
            )

    db.commit()
    return [
        ModelRead(
            name=descriptor.name,
            provider=descriptor.provider,
            is_available=descriptor.is_available,
            last_seen_at=seen_at,
        )
        for descriptor in descriptors
    ]
