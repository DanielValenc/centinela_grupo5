"""Formato de las lecturas que Monitoreo recibe por MQTT.

El contrato lo define el consumidor (services/monitoring, ReadingConsumer):
- Tópico: centinela/points/{pointId}/readings
- Cuerpo JSON: sensorId, type, value y timestamp (ISO 8601 o milisegundos epoch).
"""
import json
import re
from dataclasses import dataclass
from datetime import datetime, timezone

MEASUREMENT_TYPES = ("inclination", "crack", "soil_moisture", "rain", "water_level")

# Un identificador que no contiene "/", "+" ni "#" se puede usar dentro de un tópico.
_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]+$")


@dataclass(frozen=True)
class Reading:
    point_id: str
    sensor_id: str
    type: str
    value: float
    timestamp: datetime


def is_valid_id(identifier: str) -> bool:
    return bool(_ID_PATTERN.match(identifier))


def readings_topic(point_id: str) -> str:
    if not is_valid_id(point_id):
        raise ValueError(f"Identificador de punto inválido: {point_id!r}")
    return f"centinela/points/{point_id}/readings"


def to_payload(reading: Reading) -> str:
    """Cuerpo del mensaje MQTT: el punto va en el tópico, no en el cuerpo."""
    if reading.type not in MEASUREMENT_TYPES:
        raise ValueError(f"Tipo de medición inválido: {reading.type!r}")
    timestamp = reading.timestamp.astimezone(timezone.utc).isoformat(timespec="milliseconds")
    return json.dumps(
        {
            "sensorId": reading.sensor_id,
            "type": reading.type,
            "value": reading.value,
            "timestamp": timestamp.replace("+00:00", "Z"),
        },
        separators=(",", ":"),
    )
