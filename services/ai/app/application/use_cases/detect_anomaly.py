from app.application.ports.anomaly_detector import AnomalyDetectorPort
from app.domain.value_objects.anomaly_evaluation import AnomalyEvaluation
from app.domain.value_objects.reading import Reading


class DetectAnomalyUseCase:
    """HU-08: detectar lecturas anormales para no revisarlo todo a mano."""

    def __init__(self, detector: AnomalyDetectorPort) -> None:
        self._detector = detector

    def execute(self, reading: Reading) -> AnomalyEvaluation:
        return self._detector.evaluate(reading)
