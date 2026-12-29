from dataclasses import replace
from datetime import datetime, timezone

import pytest

from app.application.use_cases.fetch_rainfall_and_earthquakes import (
    FetchRainfallAndEarthquakes,
    PublishPendingEvents,
)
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


class Pending:
    """Como la tabla pending_event: ignora un eventId repetido."""

    def __init__(self):
        self.events, self.sent = [], set()

    def add(self, events):
        for event in events:
            if event["eventId"] not in [e["eventId"] for e in self.events]:
                self.events.append(event)

    def pending(self):
        return [e for e in self.events if e["eventId"] not in self.sent]

    def mark_sent(self, event_id):
        self.sent.add(event_id)


class Repository:
    def __init__(self, *stored, pending=None):
        self.stored, self.saved, self.pending = list(stored), [], pending

    def save(self, items, events=()):
        self.saved.extend(items)
        self.stored = [x for x in self.stored if x.timestamp not in [i.timestamp for i in items]] + list(items)
        self.pending.add(events)

    def unseen(self, items):
        return [x for x in items if x not in self.stored]

    def latest(self):
        return max(self.stored, key=lambda x: x.timestamp, default=None)


class Publisher:
    def __init__(self, broken=False):
        self.events, self.broken = [], broken

    def publish(self, event):
        if self.broken:
            raise OSError("RabbitMQ apagado")
        self.events.append(event)


def build(rains, quakes, rainfall=None, earthquakes=None, pending=None):
    pending = pending or Pending()
    rainfall, earthquakes = rainfall or Repository(), earthquakes or Repository()
    rainfall.pending = earthquakes.pending = pending
    case = FetchRainfallAndEarthquakes(Source(rains), Source(quakes), rainfall, earthquakes, pending)
    return case, pending


def run(rains, quakes, **repositories):
    case, pending = build(rains, quakes, **repositories)
    case.execute()
    return pending.events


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
    quakes = Repository()
    case, pending = build(OSError("sin red"), [quake(3)], earthquakes=quakes)

    with pytest.raises(RuntimeError, match="sin red"):
        case.execute()

    assert len(pending.events) == 1 and quakes.saved


def test_el_mismo_dato_consultado_dos_veces_genera_un_solo_evento():
    case, pending = build([rain(1)], [quake(3)])

    case.execute()
    case.execute()

    assert len(pending.events) == 2


def test_un_sismo_corregido_se_vuelve_a_enviar_con_otro_identificador():
    rainfall, earthquakes, pending = Repository(), Repository(), Pending()
    build([rain(1)], [quake(3), quake(5)], rainfall=rainfall, earthquakes=earthquakes, pending=pending)[0].execute()
    corrected = replace(quake(3), value=4.1)
    build([rain(1)], [corrected, quake(5)], rainfall=rainfall, earthquakes=earthquakes, pending=pending)[0].execute()

    quakes = [e for e in pending.events if e["kind"] == "earthquake"]
    assert [e["value"] for e in quakes] == [3.3, 4.1]
    assert quakes[0]["eventId"] != quakes[1]["eventId"]


def test_el_dato_desactualizado_tiene_su_propio_identificador_y_sale_una_vez():
    case, pending = build([rain(1)], [quake(3)])
    case.execute()
    failing, _ = build(OSError("sin red"), [quake(3)], rainfall=Repository(rain(1)), pending=pending)

    failing.execute()
    failing.execute()

    assert [e["isStale"] for e in pending.events if e["kind"] == "rainfall"] == [False, True]


def test_con_rabbitmq_apagado_todo_llega_una_sola_vez_al_volver():
    case, pending = build([rain(1)], [quake(3)])
    case.execute()

    with pytest.raises(OSError):
        PublishPendingEvents(pending, Publisher(broken=True)).execute()
    assert len(pending.pending()) == 2

    publisher = Publisher()
    send = PublishPendingEvents(pending, publisher)
    send.execute()
    send.execute()

    assert len(publisher.events) == 2 and pending.pending() == []
