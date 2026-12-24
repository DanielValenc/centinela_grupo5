import os
import random
import signal
import threading
from dataclasses import dataclass, field
from typing import Mapping, Optional

from simulator.broker import BrokerConnection
from simulator.engine import MODES, SensorSimulator, SimulationOptions, sensors_for_points
from simulator.readings import is_valid_id
from simulator.signals import load_thresholds


@dataclass(frozen=True)
class Config:
    host: str
    port: int
    username: str
    # Fuera del repr para que no aparezca si se imprime la configuración.
    password: str = field(repr=False)
    mode: str = "mixed"
    interval_seconds: float = 2.0
    yellow_rate: float = 0.10
    red_rate: float = 0.05
    points: tuple[str, ...] = ("demo-point-1",)
    seed: Optional[int] = None


def _required(env: Mapping[str, str], name: str) -> str:
    value = env.get(name, "").strip()
    if not value:
        raise ValueError(f"Falta la variable de entorno {name}")
    return value


def load_config(env: Optional[Mapping[str, str]] = None) -> Config:
    env = os.environ if env is None else env
    points = tuple(p.strip() for p in env.get("SIM_POINTS", "demo-point-1").split(",") if p.strip())
    if not points or not all(is_valid_id(p) for p in points):
        raise ValueError("SIM_POINTS debe ser una lista de identificadores separados por comas (letras, números, - y _)")
    mode = env.get("SIM_MODE", "mixed")
    if mode not in MODES:
        raise ValueError(f"SIM_MODE inválido: {mode!r}. Use {', '.join(MODES)}")
    seed = env.get("SIM_SEED")
    return Config(
        host=env.get("MQTT_HOST", "localhost"),
        port=int(env.get("MQTT_PORT", "1883")),
        username=_required(env, "MQTT_USERNAME"),
        password=_required(env, "MQTT_PASSWORD"),
        mode=mode,
        interval_seconds=float(env.get("SIM_INTERVAL_SECONDS", "2")),
        yellow_rate=float(env.get("SIM_YELLOW_RATE", "0.10")),
        red_rate=float(env.get("SIM_RED_RATE", "0.05")),
        points=points,
        seed=int(seed) if seed else None,
    )


def log(message: str) -> None:
    print(message, flush=True)


def main() -> None:
    try:
        config = load_config()
        thresholds = load_thresholds(os.environ)
    except ValueError as error:
        raise SystemExit(f"Configuración inválida: {error}") from None
    options = SimulationOptions(
        sensors=sensors_for_points(config.points),
        mode=config.mode,
        yellow_rate=config.yellow_rate,
        red_rate=config.red_rate,
        interval_seconds=config.interval_seconds,
    )

    broker = BrokerConnection(config.username, config.password, log)
    simulator = SensorSimulator(options, thresholds, broker.publish, rng=random.Random(config.seed), log=log)

    stop = threading.Event()
    signal.signal(signal.SIGINT, lambda *_: stop.set())
    signal.signal(signal.SIGTERM, lambda *_: stop.set())

    log(
        f"Simulando {len(options.sensors)} sensores en {len(config.points)} punto(s) "
        f"({', '.join(config.points)}), modo {config.mode}, cada {config.interval_seconds} s"
    )
    broker.start(config.host, config.port)
    try:
        ticks = simulator.run(stop)
    finally:
        broker.stop()
    log(f"Simulador detenido tras {ticks} rondas")


if __name__ == "__main__":
    main()
