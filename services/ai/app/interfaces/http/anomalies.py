from functools import lru_cache

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

from app.application.use_cases.detect_anomaly import DetectAnomalyUseCase
from app.domain.value_objects.measurement_type import MeasurementType
from app.domain.value_objects.reading import Reading
from app.infrastructure.ml.isolation_forest_detector import IsolationForestAnomalyDetector

router = APIRouter(prefix="/anomalies", tags=["anomalies"])


class EvaluateReadingRequest(BaseModel):
    type: MeasurementType
    value: float = Field(allow_inf_nan=False)
    deviation: float | None = Field(default=None, allow_inf_nan=False)


class EvaluateReadingResponse(BaseModel):
    """Los nombres van en camelCase, como en el contrato de eventos (`anomalyScore`)."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    type: MeasurementType
    is_anomaly: bool
    anomaly_score: float


@lru_cache
def get_detect_anomaly_use_case() -> DetectAnomalyUseCase:
    """Entrena los modelos una sola vez y reutiliza el mismo caso de uso."""
    return DetectAnomalyUseCase(IsolationForestAnomalyDetector.train())


@router.post("/evaluate", response_model=EvaluateReadingResponse)
def evaluate_reading(
    request: EvaluateReadingRequest,
    use_case: DetectAnomalyUseCase = Depends(get_detect_anomaly_use_case),
) -> EvaluateReadingResponse:
    """HU-08: responde si la lectura es normal o anómala, con su puntaje."""
    evaluation = use_case.execute(
        Reading(measurement_type=request.type, value=request.value, deviation=request.deviation)
    )
    return EvaluateReadingResponse(
        type=request.type,
        is_anomaly=evaluation.is_anomaly,
        anomaly_score=evaluation.score.value,
    )
