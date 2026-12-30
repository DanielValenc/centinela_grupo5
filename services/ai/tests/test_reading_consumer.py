import json
import logging
import uuid
from pathlib import Path
from unittest.mock import MagicMock

import pytest

from app.domain.value_objects.measurement_type import MeasurementType
from app.interfaces.http.anomalies import get_detect_anomaly_use_case
from app.interfaces.messaging import reading_consumer as consumer
from app.interfaces.messaging.reading_consumer import RabbitMqReadingListener, ReadingHandler

EXAMPLE_FILE = Path(__file__).parents[3] / "contracts/events/examples/lectura-registrada.json"
EXAMPLE = json.loads(EXAMPLE_FILE.read_text(encoding="utf-8"))


def body(**changes) -> bytes:
    return json.dumps({**EXAMPLE, "eventId": str(uuid.uuid4()), **changes}).encode()


@pytest.fixture(autouse=True)
def capture_info(caplog):
    caplog.set_level(logging.INFO)


@pytest.fixture
def use_case():
    return MagicMock(wraps=get_detect_anomaly_use_case())


@pytest.mark.parametrize("value, expected", [(20, "isAnomaly=False"), (80, "isAnomaly=True")])
def test_evalua_el_nivel_de_agua(use_case, caplog, value, expected):
    ReadingHandler(use_case).handle(body(value=value))

    assert expected in caplog.text
    assert "demo-point-1" in caplog.text
    assert "water_level-sensor-1" in caplog.text
    assert "anomalyScore=" in caplog.text


def test_acepta_el_ejemplo_del_contrato(use_case):
    ReadingHandler(use_case).handle(EXAMPLE_FILE.read_bytes())

    reading = use_case.execute.call_args.args[0]
    assert (reading.measurement_type, reading.value, reading.deviation) == (MeasurementType.WATER_LEVEL, 40, None)


def test_un_evento_repetido_se_evalua_una_sola_vez(use_case):
    handler = ReadingHandler(use_case)
    message = body()

    handler.handle(message)
    handler.handle(message)

    assert use_case.execute.call_count == 1


def test_solo_recuerda_los_ultimos_eventos(use_case):
    handler = ReadingHandler(use_case, remembered=1)
    first, second = body(), body()

    for message in (first, second, first):
        handler.handle(message)

    assert use_case.execute.call_count == 3


@pytest.mark.parametrize(
    "message",
    [
        b"hola",
        b"",
        b"\xff",
        b"[]",
        body(eventId="abc"),
        body(pointId=" "),
        body(sensorId=7),
        body(type="vibration"),
        body(type=["rain"]),
        body(unit="m"),
        body(value="40"),
        body(value=True),
        body(value=float("nan")),
        body(value=10**400),
        body(deviation="1"),
        json.dumps({k: v for k, v in EXAMPLE.items() if k != "deviation"}).encode(),
    ],
)
def test_un_mensaje_mal_formado_se_descarta_y_sigue(use_case, caplog, message):
    handler = ReadingHandler(use_case)

    handler.handle(message)
    handler.handle(body())

    assert "Evento descartado" in caplog.text
    assert use_case.execute.call_count == 1


def test_declara_la_cola_del_contrato_y_confirma_cada_mensaje(monkeypatch):
    handler = MagicMock()
    handler.handle.side_effect = [RuntimeError("falla"), None]
    listener = RabbitMqReadingListener("amqp://localhost", handler)
    connection = MagicMock()
    channel = connection.channel.return_value
    channel.consume.return_value = iter(
        [(MagicMock(delivery_tag=1), None, b"a"), (None, None, None), (MagicMock(delivery_tag=2), None, b"b")]
    )
    monkeypatch.setattr(consumer.pika, "BlockingConnection", lambda _: connection)

    listener._listen()

    channel.exchange_declare.assert_called_once_with(exchange="LecturaRegistrada", exchange_type="fanout", durable=True)
    channel.queue_declare.assert_called_once_with(queue="ai.LecturaRegistrada", durable=True)
    channel.queue_bind.assert_called_once_with(queue="ai.LecturaRegistrada", exchange="LecturaRegistrada")
    assert [call.args[0] for call in channel.basic_ack.call_args_list] == [1, 2]
    connection.close.assert_called_once()


def test_reintenta_si_rabbitmq_no_responde_y_no_escribe_la_clave(monkeypatch, caplog):
    listener = RabbitMqReadingListener("amqp://user:clave-secreta@localhost", MagicMock(), retry_delay=0)
    attempts = []

    def fail(_):
        attempts.append(1)
        if len(attempts) == 3:
            listener._stopping.set()
        raise ConnectionError("amqp://user:clave-secreta@localhost")

    monkeypatch.setattr(consumer.pika, "BlockingConnection", fail)

    listener._run()

    assert len(attempts) == 3
    assert "clave-secreta" not in caplog.text
