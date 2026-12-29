from typing import Optional, Protocol

from app.domain.entities.earthquake import Earthquake


class EarthquakeRepository(Protocol):
    def save(self, items: list[Earthquake], events: list[dict] = ()) -> None:
        """Guarda los datos y sus eventos por enviar en una sola transacción."""

    def unseen(self, items: list[Earthquake]) -> list[Earthquake]:
        """Los que no están guardados o llegan con algún valor corregido."""

    def latest(self) -> Optional[Earthquake]: ...
