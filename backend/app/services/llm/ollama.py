import json
from collections.abc import AsyncIterator, Sequence

import httpx

from app.services.llm.base import BaseLLMProvider, ModelDescriptor


class OllamaProvider(BaseLLMProvider):
    provider_name = "ollama"

    def __init__(self, *, base_url: str, timeout: float) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    async def list_models(self) -> list[ModelDescriptor]:
        async with httpx.AsyncClient(base_url=self.base_url, timeout=self.timeout) as client:
            response = await client.get("/api/tags")
            response.raise_for_status()
            payload = response.json()

        return [
            ModelDescriptor(
                name=model.get("name", "unknown"),
                provider=self.provider_name,
                is_available=True,
            )
            for model in payload.get("models", [])
        ]

    async def stream_chat(
        self,
        *,
        model: str,
        messages: Sequence[dict[str, str]],
    ) -> AsyncIterator[str]:
        payload = {
            "model": model,
            "messages": list(messages),
            "stream": True,
        }

        async with httpx.AsyncClient(base_url=self.base_url, timeout=None) as client:
            async with client.stream("POST", "/api/chat", json=payload, timeout=self.timeout) as response:
                response.raise_for_status()

                async for line in response.aiter_lines():
                    if not line:
                        continue

                    try:
                        # Ollama streams newline-delimited JSON objects.
                        chunk = json.loads(line)
                    except json.JSONDecodeError:
                        continue

                    content = chunk.get("message", {}).get("content")
                    if content:
                        yield content
