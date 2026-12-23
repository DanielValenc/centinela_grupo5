import os
import random
import signal
import threading
from dataclasses import dataclass
from typing import Mapping, Optional

import paho.mqtt.client as mqtt

from simulator.engine import MODES, SensorSimulator, SimulationOptions, sensors_for_points
from simulator.readings import is_valid_id
from simulator.signals import load_thresholds


@dataclass(frozen=True)
class Config:
    host: str
    port: int
    mode: str = "mixed"
    interval_seconds: float = 2.0
    yellow_rate: float = 0.10
    red_rate: float = 0.05
    points: tuple[str, ...] = ("demo-point-1",)
    seed: Optional[int] = None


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
        mode=mode,
        interval_seconds=float(env.get("SIM_INTERVAL_SECONDS", "2")),
        yellow_rate=float(env.get("SIM_YELLOW_RATE", "0.10")),
        red_rate=float(env.get("SIM_RED_RATE", "0.05")),
        points=points,
        seed=int(seed) if seed else None,
    )


def log(message: str) -> None:
    print(message, flush=True)


def on_connect(client, userdata, flags, reason_code, properties):
    print(f"Simulador conectado al broker MQTT (codigo: {reason_code})", flush=True)


def on_disconnect(client, userdata, disconnect_flags, reason_code, properties):
    print(f"Simulador desconectado del broker MQTT (codigo: {reason_code}); reintentando", flush=True)


def main() -> None:
    config = load_config()
    thresholds = load_thresholds(os.environ)
    options = SimulationOptions(
        sensors=sensors_for_points(config.points),
        mode=config.mode,
        yellow_rate=config.yellow_rate,
        red_rate=config.red_rate,
        interval_seconds=config.interval_seconds,
    )

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="centinela-simulator")
    client.on_connect = on_connect
    client.on_disconnect = on_disconnect

    def publish(topic: str, payload: str) -> None:
        info = client.publish(topic, payload, qos=1)
        if info.rc != mqtt.MQTT_ERR_SUCCESS:
            raise RuntimeError(f"sin conexión con el broker (código {info.rc})")

    simulator = SensorSimulator(options, thresholds, publish, rng=random.Random(config.seed), log=log)

    stop = threading.Event()
    signal.signal(signal.SIGINT, lambda *_: stop.set())
    signal.signal(signal.SIGTERM, lambda *_: stop.set())

    # La conexión se reintenta sola, incluso si el broker aún no está listo.
    client.connect_async(config.host, config.port)
    client.loop_start()
    log(
        f"Simulando {len(options.sensors)} sensores en {len(config.points)} punto(s) "
        f"({', '.join(config.points)}), modo {config.mode}, cada {config.interval_seconds} s"
    )
    try:
        ticks = simulator.run(stop)
    finally:
        client.disconnect()
        client.loop_stop()
    log(f"Simulador detenido tras {ticks} rondas")


if __name__ == "__main__":
    main()
