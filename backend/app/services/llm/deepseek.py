import json
from collections.abc import AsyncIterator, Sequence

import httpx

from app.services.llm.base import BaseLLMProvider, ModelDescriptor


class DeepSeekProvider(BaseLLMProvider):
    provider_name = "deepseek"
    cloud_models = ("deepseek-chat", "deepseek-reasoner")

    def __init__(self, *, api_key: str | None, base_url: str, timeout: float = 300.0) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def list_models(self) -> list[ModelDescriptor]:
        if not self.is_configured():
            return []

        return [
            ModelDescriptor(name=model_name, provider=self.provider_name, is_available=True)
            for model_name in self.cloud_models
        ]

    async def stream_chat(
        self,
        *,
        model: str,
        messages: Sequence[dict[str, str]],
    ) -> AsyncIterator[str]:
        if not self.api_key:
            raise RuntimeError("DeepSeek API key is not configured.")

        payload = {
            "model": model,
            "messages": list(messages),
            "stream": True,
        }
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        async with httpx.AsyncClient(base_url=self.base_url, timeout=None) as client:
            async with client.stream(
                "POST",
                "/chat/completions",
                headers=headers,
                json=payload,
                timeout=self.timeout,
            ) as response:
                try:
                    response.raise_for_status()
                except httpx.HTTPStatusError as exc:
                    message = f"DeepSeek request failed with status {response.status_code}."
                    try:
                        payload = json.loads(await response.aread())
                        error = payload.get("error", {})
                        if isinstance(error, dict) and isinstance(error.get("message"), str):
                            message = f"DeepSeek error: {error['message']}"
                    except Exception:
                        pass
                    raise RuntimeError(message) from exc

                async for line in response.aiter_lines():
                    if not line or not line.startswith("data: "):
                        continue

                    data = line[6:].strip()
                    if data == "[DONE]":
                        break

                    try:
                        chunk = json.loads(data)
                    except json.JSONDecodeError:
                        continue

                    choices = chunk.get("choices") or []
                    if not choices:
                        continue

                    delta = choices[0].get("delta", {})
                    content = delta.get("content")
                    if content:
                        yield content
