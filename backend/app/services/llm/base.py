from abc import ABC, abstractmethod
from collections.abc import AsyncIterator, Sequence
from dataclasses import dataclass


@dataclass(slots=True)
class ModelDescriptor:
    name: str
    provider: str
    is_available: bool = True


class BaseLLMProvider(ABC):
    provider_name: str

    @abstractmethod
    async def list_models(self) -> list[ModelDescriptor]:
        raise NotImplementedError

    @abstractmethod
    async def stream_chat(
        self,
        *,
        model: str,
        messages: Sequence[dict[str, str]],
    ) -> AsyncIterator[str]:
        raise NotImplementedError
