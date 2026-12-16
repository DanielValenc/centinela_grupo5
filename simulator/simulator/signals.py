"""Valores de lectura según la banda del semáforo (verde, amarillo o rojo).

Monitoreo evalúa cada lectura por su magnitud contra los umbrales THRESHOLD_<TIPO>_YELLOW
y THRESHOLD_<TIPO>_RED. El simulador lee esas mismas variables, así que si el equipo
cambia un umbral, las lecturas simuladas siguen cayendo en la banda pedida.
"""
import random
from dataclasses import dataclass
from typing import Mapping

from simulator.readings import MEASUREMENT_TYPES

BANDS = ("green", "yellow", "red")


@dataclass(frozen=True)
class Threshold:
    yellow: float
    red: float


# Mismos valores que el docker-compose y services/monitoring/.env.example.
DEFAULT_THRESHOLDS = {
    "inclination": Threshold(yellow=0.3, red=0.6),
    "vibration": Threshold(yellow=5, red=15),
    "crack": Threshold(yellow=1, red=5),
}


def load_thresholds(env: Mapping[str, str]) -> dict[str, Threshold]:
    thresholds = {}
    for type_ in MEASUREMENT_TYPES:
        default = DEFAULT_THRESHOLDS[type_]
        prefix = f"THRESHOLD_{type_.upper()}"
        yellow = _read_number(env, f"{prefix}_YELLOW", default.yellow)
        red = _read_number(env, f"{prefix}_RED", default.red)
        if not (0 < yellow < red):
            raise ValueError(f"Umbrales inválidos para {type_}: se espera 0 < amarillo < rojo")
        thresholds[type_] = Threshold(yellow=yellow, red=red)
    return thresholds


def _read_number(env: Mapping[str, str], name: str, default: float) -> float:
    raw = env.get(name)
    if raw is None or not raw.strip():
        return default
    try:
        return float(raw)
    except ValueError as error:
        raise ValueError(f"{name} debe ser un número, no {raw!r}") from error


def classify(type_: str, value: float, thresholds: Mapping[str, Threshold]) -> str:
    """Misma regla que TrafficLightRule de Monitoreo: manda la magnitud, el signo no importa."""
    threshold = thresholds[type_]
    magnitude = abs(value)
    if magnitude >= threshold.red:
        return "red"
    if magnitude >= threshold.yellow:
        return "yellow"
    return "green"


def value_in_band(type_: str, band: str, thresholds: Mapping[str, Threshold], rng: random.Random) -> float:
    if band not in BANDS:
        raise ValueError(f"Banda inválida: {band!r}")
    threshold = thresholds[type_]
    if band == "green":
        # Ruido alrededor de un tercio del umbral amarillo, siempre por debajo de él.
        magnitude = rng.gauss(threshold.yellow / 3, threshold.yellow / 15)
        magnitude = min(max(magnitude, 0.0), threshold.yellow * 0.9)
    elif band == "yellow":
        magnitude = rng.uniform(threshold.yellow * 1.05, threshold.red * 0.95)
    else:
        magnitude = rng.uniform(threshold.red * 1.05, threshold.red * 1.5)
    # En inclinación el signo solo indica el sentido del giro.
    sign = rng.choice((-1, 1)) if type_ == "inclination" else 1
    return round(sign * magnitude, 4)
