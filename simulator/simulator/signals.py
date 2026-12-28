"""Valores de lectura de cada escenario, según los segundos transcurridos.

- normal: los cinco sensores se quedan en su valor normal.
- flood: suben la lluvia y el nivel de agua; después vuelven a su valor normal y ahí se quedan.
"""
import random

SCENARIOS = ("normal", "flood")

# Unidades de contracts/readings/README.md.
NORMAL_VALUES = {"inclination": 0.1, "crack": 0.4, "soil_moisture": 30, "rain": 2, "water_level": 0.4}
# Desviación estándar del ruido.
NOISE = {"inclination": 0.02, "crack": 0.04, "soil_moisture": 1, "rain": 0.3, "water_level": 0.02}
FLOOD_PEAKS = {"rain": 34, "water_level": 1.6}

# Etapas de flood, en segundos.
FLOOD_NORMAL_SECONDS = 120
FLOOD_RISE_SECONDS = 120
FLOOD_PEAK_SECONDS = 60
FLOOD_FALL_SECONDS = 60


def validate_scenario(scenario: str) -> None:
    if scenario not in SCENARIOS:
        raise ValueError(f"Escenario inválido: {scenario!r}. Use {', '.join(SCENARIOS)}")


def flood_progress(elapsed_seconds: float) -> float:
    """Avance de la inundación: 0 es lo normal y 1 es el máximo."""
    rise_start = FLOOD_NORMAL_SECONDS
    peak_start = rise_start + FLOOD_RISE_SECONDS
    fall_start = peak_start + FLOOD_PEAK_SECONDS
    if elapsed_seconds < rise_start:
        return 0.0
    if elapsed_seconds < peak_start:
        return (elapsed_seconds - rise_start) / FLOOD_RISE_SECONDS
    if elapsed_seconds < fall_start:
        return 1.0
    return max(0.0, 1 - (elapsed_seconds - fall_start) / FLOOD_FALL_SECONDS)


def scenario_value(scenario: str, type_: str, elapsed_seconds: float, rng: random.Random) -> float:
    validate_scenario(scenario)
    value = NORMAL_VALUES[type_]
    if scenario == "flood" and type_ in FLOOD_PEAKS:
        value += (FLOOD_PEAKS[type_] - value) * flood_progress(elapsed_seconds)
    # El ruido no puede dar valores negativos ni cambiar el signo de la inclinación.
    return round(max(0.0, rng.gauss(value, NOISE[type_])), 4)
