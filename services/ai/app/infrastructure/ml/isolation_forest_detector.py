import numpy as np
from sklearn.ensemble import IsolationForest

from app.application.ports.anomaly_detector import AnomalyDetectorPort, UnsupportedMeasurementError
from app.domain.value_objects.anomaly_evaluation import AnomalyEvaluation
from app.domain.value_objects.anomaly_score import AnomalyScore
from app.domain.value_objects.measurement_type import MeasurementType
from app.domain.value_objects.reading import Reading
from app.infrastructure.ml.simulated_readings import SimulatedReadingGenerator

DEFAULT_SAMPLES_PER_TYPE = 4000
# Fracción de las lecturas normales de entrenamiento que se aceptan como "falsa alarma".
# Es baja a propósito: llegan lecturas cada 2 segundos y no queremos avisos de más.
# Con datos simulados nuevos, 0,005 dio 0,3 a 0,6 % de falsas alarmas y detectó todas las
# anomalías; con 0,001 la humedad del suelo se dejaba pasar el 16 % de las anomalías.
DEFAULT_CONTAMINATION = 0.005
# Cuántas lecturas ve cada árbol. Con el valor por defecto de scikit-learn (256) el modelo
# era menos preciso con la humedad del suelo (84 % de detección frente a 100 %).
DEFAULT_MAX_SAMPLES = 1024
DEFAULT_SEED = 42


class IsolationForestAnomalyDetector(AnomalyDetectorPort):
    """Detecta anomalías con Isolation Forest. Hay modelos separados por tipo de medición.

    Cómo decide: cada modelo aprende cómo se ven las lecturas normales de un sensor.
    Una lectura que se aísla con muy pocos cortes aleatorios es rara, o sea, anómala.

    Puntaje: va de 0 a 1. Cerca de 0,5 o menos es lo normal; cerca de 1 es muy anómalo.
    Es el opuesto de `score_samples` de scikit-learn, que devuelve valores negativos.

    Dos modelos por tipo:
    - Con la diferencia contra la línea base de la vivienda (valor y diferencia). Es el
      principal: detecta lecturas fuera del patrón de esa vivienda.
    - Solo con el valor. Se usa mientras la vivienda toma su línea base y la diferencia
      viene vacía. Solo detecta valores fuera del rango normal del sensor.
    """

    def __init__(
        self,
        models: dict[MeasurementType, IsolationForest],
        value_only_models: dict[MeasurementType, IsolationForest] | None = None,
    ) -> None:
        self._models = models
        self._value_only_models = value_only_models or {}

    @classmethod
    def train(
        cls,
        generator: SimulatedReadingGenerator | None = None,
        samples_per_type: int = DEFAULT_SAMPLES_PER_TYPE,
        contamination: float = DEFAULT_CONTAMINATION,
        seed: int = DEFAULT_SEED,
    ) -> "IsolationForestAnomalyDetector":
        """Entrena los modelos de cada tipo de sensor con lecturas normales simuladas."""
        generator = generator or SimulatedReadingGenerator(seed)
        models = {}
        value_only_models = {}
        for measurement_type in MeasurementType:
            normal_readings = generator.normal(measurement_type, samples_per_type)
            models[measurement_type] = cls._new_forest(contamination, seed).fit(normal_readings)
            value_only_models[measurement_type] = cls._new_forest(contamination, seed).fit(normal_readings[:, :1])
        return cls(models, value_only_models)

    def evaluate(self, reading: Reading) -> AnomalyEvaluation:
        if reading.deviation is None:
            model = self._value_only_models.get(reading.measurement_type)
            features = np.array([[reading.value]])
        else:
            model = self._models.get(reading.measurement_type)
            features = np.array([[reading.value, reading.deviation]])
        if model is None:
            raise UnsupportedMeasurementError(f"no hay modelo para {reading.measurement_type!r}")

        # Un solo recorrido del bosque. scikit-learn marca como anómala (predict = -1) a la
        # lectura cuyo score_samples queda por debajo de offset_, que es el corte que se
        # calculó al entrenar con `contamination`.
        raw_score = float(model.score_samples(features)[0])
        is_anomaly = bool(raw_score < model.offset_)
        score = round(min(max(-raw_score, 0.0), 1.0), 4)
        return AnomalyEvaluation(is_anomaly=is_anomaly, score=AnomalyScore(score))

    @staticmethod
    def _new_forest(contamination: float, seed: int) -> IsolationForest:
        return IsolationForest(
            n_estimators=100,
            max_samples=DEFAULT_MAX_SAMPLES,
            contamination=contamination,
            random_state=seed,
        )
