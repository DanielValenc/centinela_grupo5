from dataclasses import dataclass

from app.domain.value_objects.anomaly_score import AnomalyScore


@dataclass(frozen=True)
class AnomalyEvaluation:
    """Resultado de evaluar una lectura: si es anómala y con qué puntaje.

    Solo informa. No cambia el nivel de riesgo ni envía avisos: eso lo decide Alertas.
    """

    is_anomaly: bool
    score: AnomalyScore
