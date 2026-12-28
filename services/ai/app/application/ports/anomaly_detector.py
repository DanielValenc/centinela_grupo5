from abc import ABC, abstractmethod

from app.domain.value_objects.anomaly_evaluation import AnomalyEvaluation
from app.domain.value_objects.reading import Reading


class UnsupportedMeasurementError(ValueError):
    """El detector no tiene modelo para ese tipo de medición."""


class AnomalyDetectorPort(ABC):
    @abstractmethod
    def evaluate(self, reading: Reading) -> AnomalyEvaluation:
        """Dice si la lectura es normal o anómala, con su puntaje."""
