import mimetypes
import re
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings


TEXT_EXTENSIONS = {
    ".txt",
    ".md",
    ".json",
    ".csv",
    ".py",
    ".js",
    ".ts",
    ".tsx",
    ".jsx",
    ".html",
    ".css",
    ".sql",
    ".yaml",
    ".yml",
    ".xml",
    ".log",
}


@dataclass(slots=True)
class PendingAttachment:
    original_filename: str
    stored_filename: str
    content_type: str | None
    size_bytes: int
    relative_path: str
    extracted_text: str | None


def _safe_filename(filename: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "-", filename).strip(".-")
    return cleaned or "upload"


def _should_extract_text(path: Path, content_type: str | None) -> bool:
    if path.suffix.lower() in TEXT_EXTENSIONS:
        return True
    return bool(content_type and content_type.startswith("text/"))


async def save_uploads(files: list[UploadFile]) -> list[PendingAttachment]:
    settings = get_settings()

    if len(files) > settings.max_upload_files:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"You can upload up to {settings.max_upload_files} files at a time.",
        )

    saved: list[PendingAttachment] = []
    max_bytes = settings.max_upload_size_mb * 1024 * 1024

    for file in files:
        original_name = file.filename or "upload"
        safe_name = _safe_filename(original_name)
        stored_name = f"{uuid.uuid4()}-{safe_name}"
        target_path = settings.uploads_dir / stored_name
        raw = await file.read()

        if len(raw) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"'{original_name}' is larger than {settings.max_upload_size_mb} MB.",
            )

        target_path.write_bytes(raw)
        content_type = file.content_type or mimetypes.guess_type(original_name)[0]
        extracted_text: str | None = None

        if _should_extract_text(target_path, content_type):
            try:
                extracted_text = raw.decode("utf-8", errors="ignore").strip()
            except Exception:
                extracted_text = None

        saved.append(
            PendingAttachment(
                original_filename=original_name,
                stored_filename=stored_name,
                content_type=content_type,
                size_bytes=len(raw),
                relative_path=stored_name,
                extracted_text=extracted_text[:12000] if extracted_text else None,
            )
        )

    return saved


def build_attachment_context(attachments: list[PendingAttachment]) -> str:
    if not attachments:
        return ""

    sections: list[str] = ["Attached files:"]

    for attachment in attachments:
        descriptor = f"- {attachment.original_filename}"
        if attachment.content_type:
            descriptor += f" ({attachment.content_type})"
        sections.append(descriptor)

        if attachment.extracted_text:
            sections.append(f"Contents of {attachment.original_filename}:")
            sections.append(attachment.extracted_text)

    return "\n".join(sections)
