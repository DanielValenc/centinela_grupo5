from app.application.ports.anomaly_detector import AnomalyDetectorPort
from app.application.use_cases.detect_anomaly import DetectAnomalyUseCase
from app.domain.value_objects.anomaly_evaluation import AnomalyEvaluation
from app.domain.value_objects.anomaly_score import AnomalyScore
from app.domain.value_objects.measurement_type import MeasurementType
from app.domain.value_objects.reading import Reading


class FakeDetector(AnomalyDetectorPort):
    """Detector falso: así probamos el caso de uso sin entrenar ningún modelo."""

    def __init__(self, evaluation: AnomalyEvaluation) -> None:
        self.evaluation = evaluation
        self.received: list[Reading] = []

    def evaluate(self, reading: Reading) -> AnomalyEvaluation:
        self.received.append(reading)
        return self.evaluation


def test_devuelve_la_evaluacion_del_detector():
    expected = AnomalyEvaluation(is_anomaly=True, score=AnomalyScore(0.9))
    detector = FakeDetector(expected)
    reading = Reading(MeasurementType.WATER_LEVEL, value=80.0, deviation=60.0)

    result = DetectAnomalyUseCase(detector).execute(reading)

    assert result == expected


def test_le_pasa_la_lectura_al_detector_sin_modificarla():
    detector = FakeDetector(AnomalyEvaluation(is_anomaly=False, score=AnomalyScore(0.4)))
    reading = Reading(MeasurementType.INCLINATION, value=0.02, deviation=0.01)

    DetectAnomalyUseCase(detector).execute(reading)

    assert detector.received == [reading]
