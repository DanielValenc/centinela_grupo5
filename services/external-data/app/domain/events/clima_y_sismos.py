"""Evento ClimaYSismos, con los campos del contrato de eventos."""
import json
from datetime import timezone
from uuid import NAMESPACE_URL, uuid5

from app.domain.entities.earthquake import Earthquake


def to_event(item) -> dict:
    is_quake = isinstance(item, Earthquake)
    event = {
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
    # El identificador sale del contenido: el mismo dato repite eventId y uno corregido estrena otro.
    content = json.dumps(event, sort_keys=True)
    return {"eventId": str(uuid5(NAMESPACE_URL, f"centinela:ClimaYSismos:{content}")), **event}
