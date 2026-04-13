from functools import lru_cache

from app.core.config import get_settings
from app.services.llm.base import BaseLLMProvider
from app.services.llm.ollama import OllamaProvider


@lru_cache
def get_llm_provider() -> BaseLLMProvider:
    settings = get_settings()
    provider_name = settings.llm_provider.lower()

    if provider_name == "ollama":
        return OllamaProvider(
            base_url=settings.ollama_base_url,
            timeout=settings.ollama_request_timeout,
        )

    raise ValueError(f"Unsupported LLM provider: {settings.llm_provider}")
