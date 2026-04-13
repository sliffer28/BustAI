from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import admin, auth, chats, models
from app.core.config import get_settings
from app.db.init_db import init_db, seed_default_admin
from app.db.session import SessionLocal


settings = get_settings()
settings.ensure_directories()


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings.ensure_directories()
    init_db()
    with SessionLocal() as session:
        seed_default_admin(session)
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=settings.api_v1_prefix)
app.include_router(chats.router, prefix=settings.api_v1_prefix)
app.include_router(models.router, prefix=settings.api_v1_prefix)
app.include_router(admin.router, prefix=settings.api_v1_prefix)
app.mount(settings.uploads_url_prefix, StaticFiles(directory=settings.uploads_dir), name="uploads")


@app.get("/health")
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}


frontend_dist_dir = settings.frontend_dist_dir
frontend_index = frontend_dist_dir / "index.html"


def _resolve_frontend_asset(path: str) -> Path:
    normalized = path.strip("/")
    if not normalized:
        return frontend_index
    return frontend_dist_dir / normalized


@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str):
    if not frontend_index.exists():
        return {"detail": "Frontend build not found."}

    candidate = _resolve_frontend_asset(full_path)
    if candidate.exists() and candidate.is_file():
        return FileResponse(candidate)

    return FileResponse(frontend_index)
