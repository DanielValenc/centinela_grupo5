"""Precipitación histórica mensual publicada por el INAMHI."""
import csv
import io
import math
from datetime import datetime, timedelta, timezone

from app.domain.entities.rainfall import Rainfall
from app.infrastructure.sources.http import download

URL = ("https://www.datosabiertos.gob.ec/dataset/eaa8894f-68d1-4a15-80f8-1a6f528f946c/resource/"
       "98c77d18-e863-4e00-8a22-eb47f2981d9c/download/inamhi-precipitacion-2019diciembre.csv")
ECUADOR = timezone(timedelta(hours=-5))
MONTHS = "ene feb mar abr may jun jul ago sep oct nov dic".split()
HEADER = ["Estacion", "NombreEstacion", "longitud2", "latitud2", "altitud", "anio", *MONTHS]
STATION = "M0024"  # Iñaquito


def _number(text: str) -> float:
    value = float(text.replace(",", "."))
    if not math.isfinite(value):
        raise ValueError("Valor no finito en el CSV")
    return value


def parse(content: bytes, station: str = STATION) -> list[Rainfall]:
    reader = csv.DictReader(io.StringIO(content.decode("cp850")), delimiter=";")
    if reader.fieldnames != HEADER:
        raise ValueError("El encabezado del CSV del INAMHI cambió")
    rows = []
    for row in reader:
        if row["Estacion"].strip() != station:
            continue
        if None in row or None in row.values():
            raise ValueError(f"Fila incompleta o con columnas adicionales: {station}")
        latitude, longitude = _number(row["latitud2"]), _number(row["longitud2"])
        for month, name in enumerate(MONTHS, start=1):
            text = row[name].strip()
            if text in ("", "NA", "-9999"):
                continue
            value = _number(text)
            if value < 0:
                raise ValueError("Lluvia mensual negativa")
            at = datetime(int(row["anio"]), month, 1, tzinfo=ECUADOR)
            # Es historial: se guarda marcado como desactualizado.
            rows.append(Rainfall("inamhi", latitude, longitude, value, at,
                                 is_estimate=False, is_stale=True))
    if not rows:
        raise ValueError("Sin historial INAMHI para la estación")
    return rows


class InamhiRainfallSource:
    def __init__(self, get=download):
        self._get = get

    def fetch(self) -> list[Rainfall]:
        return parse(self._get(URL, 60))
