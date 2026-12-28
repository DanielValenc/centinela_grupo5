from typing import Optional, Protocol

from app.domain.entities.rainfall import Rainfall


class RainfallRepository(Protocol):
    def save(self, items: list[Rainfall]) -> None: ...

    def latest(self) -> Optional[Rainfall]:
        """Última lluvia reciente guardada (no el historial)."""
