from typing import Protocol


class EventPublisher(Protocol):
    def publish(self, event: dict) -> None: ...
