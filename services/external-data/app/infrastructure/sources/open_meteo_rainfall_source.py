"""Lluvia horaria estimada por Open-Meteo (últimas 24 horas completas)."""
import json
import math
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

from app.domain.entities.rainfall import Rainfall
from app.infrastructure.sources.http import download

ECUADOR = timezone(timedelta(hours=-5))
API = "https://api.open-meteo.com/v1/forecast"
INAQUITO = (-0.1783, -78.4877)


def parse(data: dict, now: datetime, latitude: float, longitude: float) -> list[Rainfall]:
    if data["hourly_units"]["precipitation"] != "mm" or data["utc_offset_seconds"] != -18000:
        raise ValueError("Unidad o zona horaria inesperada")
    end = now.astimezone(ECUADOR).replace(minute=0, second=0, microsecond=0)
    hours = data["hourly"]
    rows = {}
    for text, mm in zip(hours["time"], hours["precipitation"], strict=True):
        at = datetime.fromisoformat(text).replace(tzinfo=ECUADOR)
        if not end - timedelta(hours=24) < at <= end or mm is None:
            continue
        if type(mm) not in (float, int) or not math.isfinite(mm) or mm < 0:
            raise ValueError("Precipitación inválida")
        rows[at] = Rainfall("open_meteo", latitude, longitude, float(mm), at, is_estimate=True)
    if end not in rows:
        raise ValueError("Falta la última hora completa")
    return list(rows.values())


class OpenMeteoRainfallSource:
    def __init__(self, position=INAQUITO, get=download):
        self._latitude, self._longitude = position
        self._get = get

    def fetch(self) -> list[Rainfall]:
        url = API + "?" + urlencode({
            "latitude": self._latitude, "longitude": self._longitude,
            "hourly": "precipitation", "past_hours": 24, "forecast_hours": 1,
            "timezone": "America/Guayaquil",
        })
        data = json.loads(self._get(url))
        return parse(data, datetime.now(ECUADOR), self._latitude, self._longitude)
