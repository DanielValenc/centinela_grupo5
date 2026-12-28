from datetime import datetime, timezone

import pytest

from app.application.use_cases.fetch_rainfall_and_earthquakes import FetchRainfallAndEarthquakes
from app.domain.entities.earthquake import Earthquake
from app.domain.entities.rainfall import Rainfall


def at(hour):
    return datetime(2026, 12, 15, hour, tzinfo=timezone.utc)


def rain(hour):
    return Rainfall("open_meteo", -0.17, -78.48, 1.0, at(hour), is_estimate=True)


def quake(hour):
    return Earthquake(f"igepn{hour}", -2.0, -79.0, 3.3, 10.0, at(hour))


class Source:
    def __init__(self, items):
        self.items = items

    def fetch(self):
        if isinstance(self.items, Exception):
            raise self.items
        return self.items


class Repository:
    def __init__(self, previous=None):
        self.previous, self.saved = previous, []

    def save(self, items):
        self.saved.extend(items)

    def latest(self):
        return self.previous


class Publisher:
    def __init__(self):
        self.events = []

    def publish(self, event):
        self.events.append(event)


def run(rains, quakes, rainfall=None, earthquakes=None):
    publisher = Publisher()
    FetchRainfallAndEarthquakes(Source(rains), Source(quakes), rainfall or Repository(),
                                earthquakes or Repository(), publisher).execute()
    return publisher.events


def test_primera_consulta_publica_la_ultima_observacion_de_cada_fuente():
    events = run([rain(1), rain(2)], [quake(3)])

    assert [e["timestamp"] for e in events] == ["2026-12-15T02:00:00Z", "2026-12-15T03:00:00Z"]
    assert events[0]["kind"] == "rainfall" and "depthKm" not in events[0]
    assert events[1]["depthKm"] == 10.0
    assert len({e["eventId"] for e in events}) == 2


def test_publica_todos_los_sismos_nuevos_en_orden():
    events = run([rain(1)], [quake(5), quake(3), quake(1)], earthquakes=Repository(quake(1)))

    assert [e["timestamp"][11:13] for e in events[1:]] == ["03", "05"]


def test_fuente_caida_envia_el_ultimo_dato_como_desactualizado():
    events = run(OSError("sin red"), [quake(3)], rainfall=Repository(rain(1)))

    assert events[0]["isStale"] is True
    assert events[1]["isStale"] is False


def test_respuesta_vacia_cuenta_como_fuente_caida():
    events = run([], [quake(3)], rainfall=Repository(rain(1)))

    assert events[0]["isStale"] is True


def test_sin_respaldo_falla_pero_procesa_la_otra_fuente():
    publisher, quakes = Publisher(), Repository()
    case = FetchRainfallAndEarthquakes(Source(OSError("sin red")), Source([quake(3)]),
                                       Repository(), quakes, publisher)

    with pytest.raises(RuntimeError, match="sin red"):
        case.execute()

    assert len(publisher.events) == 1 and quakes.saved
