from typing import Protocol

from app.domain.entities.earthquake import Earthquake


class EarthquakeSource(Protocol):
    def fetch(self) -> list[Earthquake]: ...
