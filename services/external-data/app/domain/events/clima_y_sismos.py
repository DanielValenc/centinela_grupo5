"""Evento ClimaYSismos, con los campos del contrato de eventos."""
from datetime import timezone
from uuid import uuid4

from app.domain.entities.earthquake import Earthquake


def to_event(item) -> dict:
    is_quake = isinstance(item, Earthquake)
    event = {
        "eventId": str(uuid4()),
        "kind": "earthquake" if is_quake else "rainfall",
        "source": item.source,
        "latitude": item.latitude,
        "longitude": item.longitude,
        "value": item.value,
        "isEstimate": item.is_estimate,
        "isStale": item.is_stale,
        "timestamp": item.timestamp.astimezone(timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    if is_quake:
        event["depthKm"] = item.depth_km
    return event
