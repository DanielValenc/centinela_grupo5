from typing import Protocol


class PendingEventRepository(Protocol):
    def add(self, events: list[dict]) -> None:
        """Deja eventos por enviar. Uno con un eventId ya registrado se ignora."""

    def pending(self) -> list[dict]:
        """Eventos sin enviar, del más antiguo al más nuevo."""

    def mark_sent(self, event_id: str) -> None: ...
