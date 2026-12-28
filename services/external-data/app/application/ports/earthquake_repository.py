from typing import Optional, Protocol

from app.domain.entities.earthquake import Earthquake


class EarthquakeRepository(Protocol):
    def save(self, items: list[Earthquake]) -> None: ...

    def latest(self) -> Optional[Earthquake]: ...
