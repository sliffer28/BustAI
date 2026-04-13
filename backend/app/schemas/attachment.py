from datetime import datetime

from pydantic import BaseModel


class AttachmentRead(BaseModel):
    id: str
    original_filename: str
    content_type: str | None = None
    size_bytes: int
    url_path: str
    created_at: datetime
