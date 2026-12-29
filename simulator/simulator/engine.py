import random
import threading
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Callable, Optional, Sequence

from simulator.readings import MEASUREMENT_TYPES, Reading, is_valid_id, readings_topic, to_payload
from simulator.signals import scenario_value, validate_scenario


@dataclass(frozen=True)
class SensorSpec:
    point_id: str
    sensor_id: str
    type: str


@dataclass(frozen=True)
class SimulationOptions:
    sensors: Sequence[SensorSpec]
    scenario: str = "normal"
    interval_seconds: float = 2.0


def sensors_for_points(point_ids: Sequence[str]) -> list[SensorSpec]:
    """Un sensor por tipo de medición en cada punto."""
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
    validate_scenario(options.scenario)
    if not options.interval_seconds > 0:
        raise ValueError("El intervalo debe ser mayor que 0")


class SensorSimulator:
    """Publica una lectura por sensor en cada ronda.

    El escenario empieza en la primera ronda y avanza con el tiempo transcurrido.
    """

    def __init__(
        self,
        options: SimulationOptions,
        publish: Callable[[str, str], bool],
        rng: Optional[random.Random] = None,
        now: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
        clock: Callable[[], float] = time.monotonic,
        log: Callable[[str], None] = lambda message: None,
    ) -> None:
        validate_options(options)
        self._options = options
        self._publish = publish
        self._rng = rng or random.Random()
        self._now = now
        self._clock = clock
        self._started_at: Optional[float] = None
        self._log = log

    def tick(self) -> list[Reading]:
        """Una ronda. Devuelve las lecturas enviadas o en espera, no las perdidas."""
        if self._started_at is None:
            self._started_at = self._clock()
        elapsed_seconds = self._clock() - self._started_at
        published = []
        for sensor in self._options.sensors:
            value = scenario_value(self._options.scenario, sensor.type, elapsed_seconds, self._rng)
            reading = Reading(sensor.point_id, sensor.sensor_id, sensor.type, value, self._now())
            try:
                if self._publish(readings_topic(reading.point_id), to_payload(reading)):
                    published.append(reading)
            except Exception as error:  # un sensor que falla no detiene a los demás
                self._log(f"Se perdió la lectura de {sensor.sensor_id} ({sensor.point_id}): {error}")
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
