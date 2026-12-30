import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.interfaces.http.anomalies import get_detect_anomaly_use_case
from app.interfaces.http.anomalies import router as anomalies_router
from app.interfaces.http.health import router as health_router
from app.interfaces.messaging.reading_consumer import RabbitMqReadingListener, ReadingHandler


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Entrena los modelos al arrancar para que la primera petición no espere.
    use_case = get_detect_anomaly_use_case()

    listener = None
    url = os.getenv("RABBITMQ_URL")
    if url:
        listener = RabbitMqReadingListener(url, ReadingHandler(use_case))
        listener.start()
    else:
        logging.getLogger("uvicorn.error").warning("Sin RABBITMQ_URL: no se leerán eventos")

    yield

    if listener:
        listener.stop()


app = FastAPI(title="centinela-ai", lifespan=lifespan)
app.include_router(health_router)
app.include_router(anomalies_router)
