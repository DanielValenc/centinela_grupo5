import os
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.application.use_cases.fetch_rainfall_and_earthquakes import (
    FetchRainfallAndEarthquakes,
    PublishPendingEvents,
)
from app.infrastructure.messaging.rabbitmq_event_publisher import RabbitMqEventPublisher
from app.infrastructure.persistence.postgres_earthquake_repository import PostgresEarthquakeRepository
from app.infrastructure.persistence.postgres_pending_event_repository import PostgresPendingEventRepository
from app.infrastructure.persistence.postgres_rainfall_repository import PostgresRainfallRepository
from app.infrastructure.scheduling.hourly_worker import HourlyWorker
from app.infrastructure.sources.ig_epn_earthquake_source import IgEpnEarthquakeSource
from app.infrastructure.sources.inamhi_rainfall_source import InamhiRainfallSource
from app.infrastructure.sources.open_meteo_rainfall_source import OpenMeteoRainfallSource
from app.interfaces.http.health import router as health_router


def build_worker(env=os.environ) -> HourlyWorker:
    database = {
        "host": env["POSTGRES_HOST"],
        "port": int(env.get("POSTGRES_PORT", "5432")),
        "dbname": env["POSTGRES_DB"],
        "user": env["POSTGRES_USER"],
        "password": env["POSTGRES_PASSWORD"],
        "options": f"-c search_path={env.get('POSTGRES_SCHEMA', 'external_data')}",
        "connect_timeout": 10,
    }
    rainfall = PostgresRainfallRepository(database)
    earthquakes = PostgresEarthquakeRepository(database)
    pending = PostgresPendingEventRepository(database)
    publisher = RabbitMqEventPublisher(env["RABBITMQ_URL"])
    use_case = FetchRainfallAndEarthquakes(
        OpenMeteoRainfallSource(), IgEpnEarthquakeSource(), rainfall, earthquakes, pending)
    # RabbitMQ no se prepara aquí: si está caído, igual se consulta y los eventos esperan.
    return HourlyWorker((rainfall, earthquakes, pending), use_case, InamhiRainfallSource(), rainfall,
                        PublishPendingEvents(pending, publisher))


@asynccontextmanager
async def lifespan(_: FastAPI):
    worker = build_worker()
    worker.start()
    yield
    worker.stop()


app = FastAPI(title="centinela-external-data", lifespan=lifespan)
app.include_router(health_router)
