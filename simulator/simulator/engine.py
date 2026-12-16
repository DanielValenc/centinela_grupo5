import random
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Callable, Mapping, Optional, Sequence

from simulator.readings import MEASUREMENT_TYPES, Reading, is_valid_id, readings_topic, to_payload
from simulator.signals import BANDS, Threshold, value_in_band

MODES = ("green", "yellow", "red", "mixed")


@dataclass(frozen=True)
class SensorSpec:
    point_id: str
    sensor_id: str
    type: str


@dataclass(frozen=True)
class SimulationOptions:
    sensors: Sequence[SensorSpec]
    mode: str = "mixed"
    # En modo mixed: probabilidad de que un punto esté en amarillo o en rojo en cada ronda.
    yellow_rate: float = 0.10
    red_rate: float = 0.05
    interval_seconds: float = 2.0


def sensors_for_points(point_ids: Sequence[str]) -> list[SensorSpec]:
    """Un sensor por tipo de medición en cada punto (mismos nombres que publish-test-readings)."""
    return [
        SensorSpec(point_id=point_id, sensor_id=f"{type_}-sensor-1", type=type_)
        for point_id in point_ids
        for type_ in MEASUREMENT_TYPES
    ]


def validate_options(options: SimulationOptions) -> None:
    if not options.sensors:
        raise ValueError("Debe haber al menos un sensor")
    seen = set()
    for sensor in options.sensors:
        if not is_valid_id(sensor.point_id) or not is_valid_id(sensor.sensor_id):
            raise ValueError(f"Identificador inválido en {sensor}")
        if sensor.type not in MEASUREMENT_TYPES:
            raise ValueError(f"Tipo de medición inválido: {sensor.type!r}")
        key = (sensor.point_id, sensor.sensor_id)
        if key in seen:
            raise ValueError(f"Sensor repetido: {key}")
        seen.add(key)
    if options.mode not in MODES:
        raise ValueError(f"Modo inválido: {options.mode!r}. Use {', '.join(MODES)}")
    if not (0 <= options.yellow_rate <= 1 and 0 <= options.red_rate <= 1):
        raise ValueError("Las tasas de amarillo y rojo deben estar entre 0 y 1")
    if options.yellow_rate + options.red_rate > 1:
        raise ValueError("La suma de las tasas de amarillo y rojo no puede superar 1")
    if not options.interval_seconds > 0:
        raise ValueError("El intervalo debe ser mayor que 0")


class SensorSimulator:
    """Publica una lectura por sensor en cada ronda.

    Todos los sensores de un mismo punto comparten la banda de la ronda, de modo que el
    semáforo del punto (el peor estado entre sus sensores) coincide con la banda pedida.
    """

    def __init__(
        self,
        options: SimulationOptions,
        thresholds: Mapping[str, Threshold],
        publish: Callable[[str, str], None],
        rng: Optional[random.Random] = None,
        now: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
        log: Callable[[str], None] = lambda message: None,
    ) -> None:
        validate_options(options)
        self._options = options
        self._thresholds = thresholds
        self._publish = publish
        self._rng = rng or random.Random()
        self._now = now
        self._log = log

    def _next_band(self) -> str:
        mode = self._options.mode
        if mode != "mixed":
            return mode
        roll = self._rng.random()
        if roll < self._options.red_rate:
            return "red"
        if roll < self._options.red_rate + self._options.yellow_rate:
            return "yellow"
        return "green"

    def tick(self) -> list[Reading]:
        """Una ronda. Devuelve las lecturas que se publicaron bien."""
        bands = {point_id: self._next_band() for point_id in dict.fromkeys(s.point_id for s in self._options.sensors)}
        published = []
        for sensor in self._options.sensors:
            value = value_in_band(sensor.type, bands[sensor.point_id], self._thresholds, self._rng)
            reading = Reading(sensor.point_id, sensor.sensor_id, sensor.type, value, self._now())
            try:
                self._publish(readings_topic(reading.point_id), to_payload(reading))
                published.append(reading)
            except Exception as error:  # un sensor que falla no detiene a los demás
                self._log(f"No se pudo publicar la lectura de {sensor.sensor_id} ({sensor.point_id}): {error}")
        return published

    def run(self, stop: threading.Event, max_ticks: Optional[int] = None) -> int:
        """Publica rondas hasta max_ticks o hasta que se active `stop`. Devuelve las rondas hechas."""
        ticks = 0
        while not stop.is_set() and (max_ticks is None or ticks < max_ticks):
            self.tick()
            ticks += 1
            if max_ticks is not None and ticks >= max_ticks:
                break
            stop.wait(self._options.interval_seconds)
        return ticks
