import math
from dataclasses import dataclass


class InvalidAnomalyScoreError(ValueError):
    """El puntaje de anomalía está fuera del rango permitido."""


@dataclass(frozen=True)
class AnomalyScore:
    """Puntaje de anomalía entre 0 y 1.

    Mientras más cerca de 1, más raro es el valor respecto a lo normal.
    Es el puntaje del artículo original de Isolation Forest (Liu, Ting y Zhou, 2008).
    """

    value: float

    def __post_init__(self) -> None:
        if not math.isfinite(self.value) or not 0.0 <= self.value <= 1.0:
            raise InvalidAnomalyScoreError("el puntaje debe estar entre 0 y 1")
