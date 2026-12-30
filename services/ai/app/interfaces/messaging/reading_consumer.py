"""Recibe LecturaRegistrada desde RabbitMQ y evalúa cada lectura apenas llega (HU-08).

El formato del evento está en `contracts/events/README.md`.
"""
import json
import logging
import math
import threading
import uuid
from collections import OrderedDict

import pika

from app.application.use_cases.detect_anomaly import DetectAnomalyUseCase
from app.domain.value_objects.measurement_type import MeasurementType
from app.domain.value_objects.reading import Reading

# Monitoreo declara lo mismo: con opciones distintas RabbitMQ rechazaría la segunda declaración.
EXCHANGE = "LecturaRegistrada"
QUEUE = "ai.LecturaRegistrada"

UNITS = {
    MeasurementType.INCLINATION: "deg",
    MeasurementType.CRACK: "mm",
    MeasurementType.SOIL_MOISTURE: "%",
    MeasurementType.RAIN: "mm",
    MeasurementType.WATER_LEVEL: "%",
}

RETRY_DELAY_SECONDS = 5.0
REMEMBERED_EVENTS = 10_000

# Colgado del logger de uvicorn para que los mensajes INFO salgan en `docker compose logs ai`.
logger = logging.getLogger("uvicorn.error").getChild("reading_consumer")


class InvalidEventError(ValueError):
    """El mensaje no cumple el contrato de LecturaRegistrada."""


def _required_text(event: dict, field: str) -> str:
    value = event.get(field)
    if not isinstance(value, str) or not value.strip():
        raise InvalidEventError(f"falta {field}")
    return value


def _number(value: object, field: str) -> float:
    # bool es un int en Python, pero no es una medición.
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise InvalidEventError(f"{field} debe ser un número")
    try:
        number = float(value)
    except OverflowError:
        raise InvalidEventError(f"{field} es demasiado grande") from None
    if not math.isfinite(number):
        raise InvalidEventError(f"{field} debe ser un número finito")
    return number


def parse_event(body: bytes) -> tuple[str, str, str, Reading]:
    """Devuelve (eventId, pointId, sensorId, lectura) o lanza InvalidEventError."""
    try:
        event = json.loads(body)
    except (ValueError, RecursionError):
        raise InvalidEventError("no es JSON") from None
    if not isinstance(event, dict):
        raise InvalidEventError("debe ser un objeto JSON")

    event_id = _required_text(event, "eventId")
    try:
        uuid.UUID(event_id)
    except ValueError:
        raise InvalidEventError("eventId debe ser un UUID") from None
    point_id = _required_text(event, "pointId")
    sensor_id = _required_text(event, "sensorId")
    try:
        measurement_type = MeasurementType(event.get("type"))
    except ValueError:
        raise InvalidEventError("tipo de medición desconocido") from None
    if event.get("unit") != UNITS[measurement_type]:
        raise InvalidEventError(f"la unidad de {measurement_type.value} debe ser {UNITS[measurement_type]}")
    if "deviation" not in event:
        raise InvalidEventError("falta deviation")

    deviation = event["deviation"]
    reading = Reading(
        measurement_type=measurement_type,
        value=_number(event.get("value"), "value"),
        deviation=None if deviation is None else _number(deviation, "deviation"),
    )
    return event_id, point_id, sensor_id, reading


class ReadingHandler:
    """Procesa un mensaje: lo valida, descarta repetidos, evalúa y escribe el resultado."""

    def __init__(self, use_case: DetectAnomalyUseCase, remembered: int = REMEMBERED_EVENTS) -> None:
        self._use_case = use_case
        self._remembered = remembered
        self._seen: OrderedDict[str, None] = OrderedDict()

    def handle(self, body: bytes) -> None:
        try:
            event_id, point_id, sensor_id, reading = parse_event(body)
        except InvalidEventError as error:
            logger.warning("Evento descartado: %s", error)
            return
        if event_id in self._seen:
            logger.info("Evento repetido, no se evalúa otra vez: eventId=%s", event_id)
            return

        evaluation = self._use_case.execute(reading)
        logger.info(
            "Lectura evaluada: pointId=%r sensorId=%r isAnomaly=%s anomalyScore=%s",
            point_id,
            sensor_id,
            evaluation.is_anomaly,
            evaluation.score.value,
        )
        self._seen[event_id] = None
        if len(self._seen) > self._remembered:
            self._seen.popitem(last=False)


class RabbitMqReadingListener:
    """Escucha la cola en un hilo aparte y vuelve a conectar si RabbitMQ se cae."""

    def __init__(self, url: str, handler: ReadingHandler, retry_delay: float = RETRY_DELAY_SECONDS) -> None:
        self._url = url
        self._handler = handler
        self._retry_delay = retry_delay
        self._stopping = threading.Event()
        self._thread = threading.Thread(target=self._run, name="reading-consumer", daemon=True)

    def start(self) -> None:
        self._thread.start()

    def stop(self) -> None:
        self._stopping.set()
        if self._thread.is_alive():
            self._thread.join(timeout=10)

    def _run(self) -> None:
        while not self._stopping.is_set():
            try:
                self._listen()
            except Exception as error:  # el hilo nunca debe morir
                # Solo el tipo de error: el texto podría incluir la URL con la clave.
                logger.error(
                    "Sin conexión con RabbitMQ (%s). Reintento en %s s",
                    type(error).__name__,
                    self._retry_delay,
                )
            self._stopping.wait(self._retry_delay)

    def _listen(self) -> None:
        connection = pika.BlockingConnection(pika.URLParameters(self._url))
        try:
            channel = connection.channel()
            channel.exchange_declare(exchange=EXCHANGE, exchange_type="fanout", durable=True)
            channel.queue_declare(queue=QUEUE, durable=True)
            channel.queue_bind(queue=QUEUE, exchange=EXCHANGE)
            channel.basic_qos(prefetch_count=10)
            logger.info("Escuchando la cola %s", QUEUE)
            # Sin mensajes devuelve (None, None, None) cada segundo y así se puede detener.
            for method, _properties, body in channel.consume(QUEUE, inactivity_timeout=1):
                if self._stopping.is_set():
                    break
                if method is not None:
                    self._process(channel, method.delivery_tag, body)
        finally:
            if connection.is_open:
                connection.close()

    def _process(self, channel, delivery_tag: int, body: bytes) -> None:
        try:
            self._handler.handle(body)
        except Exception:
            # La evaluación no depende de nada externo: repetirla fallaría igual.
            logger.exception("No se pudo evaluar el evento; se descarta")
        channel.basic_ack(delivery_tag)
