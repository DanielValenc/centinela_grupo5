from typing import Optional, Protocol

from app.domain.entities.rainfall import Rainfall


class RainfallRepository(Protocol):
    def save(self, items: list[Rainfall], events: list[dict] = ()) -> None:
        """Guarda los datos y sus eventos por enviar en una sola transacción."""

    def unseen(self, items: list[Rainfall]) -> list[Rainfall]:
        """Los que no están guardados o llegan con algún valor corregido."""

    def latest(self) -> Optional[Rainfall]:
        """Última lluvia reciente guardada (no el historial)."""
