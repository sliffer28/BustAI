from collections.abc import AsyncIterator, Sequence

import httpx

from app.services.llm.base import BaseLLMProvider, ModelDescriptor


class GeminiProvider(BaseLLMProvider):
    provider_name = "gemini"
    fallback_models = (
        "gemini-2.5-flash",
        "gemini-2.5-pro",
        "gemini-2.0-flash",
    )
    excluded_name_fragments = (
        "image",
        "tts",
        "audio",
        "robotics",
        "computer-use",
        "live-preview",
    )

    def __init__(self, *, api_key: str | None, base_url: str, timeout: float = 300.0) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def list_models(self) -> list[ModelDescriptor]:
        if not self.is_configured():
            return []

        params = {"key": self.api_key, "pageSize": 100}
        try:
            async with httpx.AsyncClient(base_url=self.base_url, timeout=self.timeout) as client:
                response = await client.get("/models", params=params)
                response.raise_for_status()
                payload = response.json()
        except httpx.HTTPError:
            return [
                ModelDescriptor(
                    name=model_name,
                    provider=self.provider_name,
                    is_available=False,
                )
                for model_name in self.fallback_models
            ]

        models: list[ModelDescriptor] = []
        for model in payload.get("models", []):
            name = model.get("name", "")
            supported_methods = model.get("supportedGenerationMethods", [])
            if "generateContent" not in supported_methods:
                continue
            if not name.startswith("models/gemini"):
                continue
            if any(fragment in name for fragment in self.excluded_name_fragments):
                continue

            models.append(
                ModelDescriptor(
                    name=name.replace("models/", "", 1),
                    provider=self.provider_name,
                    is_available=True,
                )
            )

        return models

    async def stream_chat(
        self,
        *,
        model: str,
        messages: Sequence[dict[str, str]],
    ) -> AsyncIterator[str]:
        if not self.api_key:
            raise RuntimeError("Gemini API key is not configured.")

        system_messages = [
            message["content"]
            for message in messages
            if message.get("role") == "system" and message.get("content")
        ]
        contents = []
        for message in messages:
            role = message.get("role")
            content = message.get("content")
            if not content or role == "system":
                continue

            gemini_role = "model" if role == "assistant" else "user"
            contents.append({"role": gemini_role, "parts": [{"text": content}]})

        body: dict = {"contents": contents}
        if system_messages:
            body["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_messages)}]}

        params = {"key": self.api_key}
        path = f"/models/{model}:generateContent"
        async with httpx.AsyncClient(base_url=self.base_url, timeout=self.timeout) as client:
            response = await client.post(path, params=params, json=body)
            try:
                response.raise_for_status()
            except httpx.HTTPStatusError as exc:
                message = f"Gemini request failed with status {response.status_code}."
                try:
                    payload = response.json()
                    error = payload.get("error", {})
                    if isinstance(error, dict) and isinstance(error.get("message"), str):
                        message = f"Gemini error: {error['message']}"
                except Exception:
                    pass
                raise RuntimeError(message) from exc

        payload = response.json()
        candidates = payload.get("candidates") or []
        if not candidates:
            raise RuntimeError("Gemini returned no candidates.")

        content = candidates[0].get("content", {})
        parts = content.get("parts", [])
        text = "".join(part.get("text", "") for part in parts if isinstance(part, dict))
        if not text:
            raise RuntimeError("Gemini returned an empty response.")

        yield text
