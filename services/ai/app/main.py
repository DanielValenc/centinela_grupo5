from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.interfaces.http.anomalies import get_detect_anomaly_use_case
from app.interfaces.http.anomalies import router as anomalies_router
from app.interfaces.http.health import router as health_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Entrena los modelos al arrancar para que la primera petición no espere.
    get_detect_anomaly_use_case()
    yield


app = FastAPI(title="centinela-ai", lifespan=lifespan)
app.include_router(health_router)
app.include_router(anomalies_router)
