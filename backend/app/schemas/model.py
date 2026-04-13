from datetime import datetime

from pydantic import BaseModel


class ModelRead(BaseModel):
    name: str
    provider: str
    is_available: bool = True
    last_seen_at: datetime | None = None
