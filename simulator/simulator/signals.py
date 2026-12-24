"""Valores de lectura según la banda pedida (verde, amarilla o roja).

Las bandas son solo del simulador: Monitoreo guarda las lecturas sin evaluarlas. Los umbrales
se pueden cambiar con THRESHOLD_<TIPO>_YELLOW y THRESHOLD_<TIPO>_RED, y las lecturas simuladas
siguen cayendo en la banda pedida.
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


# Límites medio y alto de contracts/readings/README.md.
DEFAULT_THRESHOLDS = {
    "inclination": Threshold(yellow=0.3, red=0.6),
    "crack": Threshold(yellow=1, red=5),
    "soil_moisture": Threshold(yellow=80, red=90),
    "rain": Threshold(yellow=20, red=28),
    # En metros: el 50 % y el 70 % de una altura de desborde inventada de 2 m, solo para el simulador.
    "water_level": Threshold(yellow=1.0, red=1.4),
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
    """Banda en la que cae un valor: manda la magnitud, el signo no importa."""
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
    elif type_ == "soil_moisture":
        # Es un porcentaje: no puede pasar de 100.
        magnitude = rng.uniform(threshold.red, 100)
    else:
        magnitude = rng.uniform(threshold.red * 1.05, threshold.red * 1.5)
    # En inclinación el signo solo indica el sentido del giro.
    sign = rng.choice((-1, 1)) if type_ == "inclination" else 1
    return round(sign * magnitude, 4)
