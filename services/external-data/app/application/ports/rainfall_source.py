from typing import Protocol

from app.domain.entities.rainfall import Rainfall


class RainfallSource(Protocol):
    def fetch(self) -> list[Rainfall]: ...
