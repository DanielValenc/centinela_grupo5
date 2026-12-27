import math
from dataclasses import dataclass

from app.domain.value_objects.measurement_type import MeasurementType


class InvalidReadingError(ValueError):
    """La lectura no se puede evaluar: sus números no son válidos."""


@dataclass(frozen=True)
class Reading:
    """Lectura de un sensor tal como la necesita la IA.

    `deviation` es la diferencia con la línea base de la vivienda. Viene vacía
    (None) mientras Monitoreo todavía está tomando la línea base.
    """

    measurement_type: MeasurementType
    value: float
    deviation: float | None = None

    def __post_init__(self) -> None:
        if not math.isfinite(self.value):
            raise InvalidReadingError("value debe ser un número finito")
        if self.deviation is not None and not math.isfinite(self.deviation):
            raise InvalidReadingError("deviation debe ser un número finito o estar vacía")
