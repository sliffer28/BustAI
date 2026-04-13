from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
FRONTEND_DIST_DIR = BASE_DIR / "frontend_dist"


class Settings(BaseSettings):
    app_name: str = "BustAI API"
    api_v1_prefix: str = "/api"
    jwt_secret_key: str = "change-me-before-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24
    database_url: str = f"sqlite:///{(DATA_DIR / 'bustyai.db').as_posix()}"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://192.168.0.197:5173",
    ]
    cors_origin_regex: str = (
        r"^https?://("
        r"localhost|"
        r"127\.0\.0\.1|"
        r"192\.168\.\d{1,3}\.\d{1,3}|"
        r"10\.\d{1,3}\.\d{1,3}\.\d{1,3}|"
        r"172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}"
        r")(:\d+)?$|^https://.*\.trycloudflare\.com$"
    )
    admin_email: str = "admin@bustyai.dev"
    admin_password: str = "ChangeMe123!"
    admin_name: str = "BustAI Admin"
    allow_open_registration: bool = True
    llm_provider: str = "ollama"
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_request_timeout: float = 300.0
    deepseek_api_key: str | None = None
    deepseek_base_url: str = "https://api.deepseek.com"
    gemini_api_key: str | None = None
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta"
    default_model: str = "deepseek-r1:8b"
    uploads_dir: Path = UPLOADS_DIR
    uploads_url_prefix: str = "/uploads"
    frontend_dist_dir: Path = FRONTEND_DIST_DIR
    max_upload_files: int = 5
    max_upload_size_mb: int = 10

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    def ensure_directories(self) -> None:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        self.uploads_dir.mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    return Settings()
