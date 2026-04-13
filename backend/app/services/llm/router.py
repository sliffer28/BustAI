from collections.abc import AsyncIterator, Sequence

from app.core.config import get_settings
from app.services.llm.base import ModelDescriptor
from app.services.llm.deepseek import DeepSeekProvider
from app.services.llm.gemini import GeminiProvider
from app.services.llm.ollama import OllamaProvider


def get_provider_instances() -> list[object]:
    settings = get_settings()
    return [
        OllamaProvider(
            base_url=settings.ollama_base_url,
            timeout=settings.ollama_request_timeout,
        ),
        DeepSeekProvider(
            api_key=settings.deepseek_api_key,
            base_url=settings.deepseek_base_url,
            timeout=settings.ollama_request_timeout,
        ),
        GeminiProvider(
            api_key=settings.gemini_api_key,
            base_url=settings.gemini_base_url,
            timeout=settings.ollama_request_timeout,
        ),
    ]


async def list_available_models() -> list[ModelDescriptor]:
    models: list[ModelDescriptor] = []

    for provider in get_provider_instances():
        try:
            provider_models = await provider.list_models()
        except Exception:
            provider_models = []
        models.extend(provider_models)

    return models


async def stream_chat_with_model(
    *,
    model: str,
    messages: Sequence[dict[str, str]],
) -> AsyncIterator[str]:
    for provider in get_provider_instances():
        try:
            provider_models = await provider.list_models()
        except Exception:
            provider_models = []

        if any(provider_model.name == model for provider_model in provider_models):
            async for chunk in provider.stream_chat(model=model, messages=messages):
                yield chunk
            return

    raise RuntimeError(f"No provider is configured for model '{model}'.")
