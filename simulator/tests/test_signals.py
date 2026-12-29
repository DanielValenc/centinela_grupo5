import random

import pytest

from simulator.readings import MEASUREMENT_TYPES
from simulator.signals import FLOOD_PEAKS, NORMAL_VALUES, scenario_value

# Límites medio y alto de contracts/readings/README.md. water_level: 50 % y 70 % de 2 metros.
LIMITS = {
    "inclination": (0.3, 0.6),
    "crack": (1, 5),
    "soil_moisture": (80, 90),
    "rain": (20, 28),
    "water_level": (1.0, 1.4),
}
FLOOD_END = 360
STEP = 2


def series(scenario, type_, start, end):
    rng = random.Random(42)
    return [scenario_value(scenario, type_, second, rng) for second in range(start, end, STEP)]


@pytest.mark.parametrize("type_", MEASUREMENT_TYPES)
def test_normal_nunca_llega_al_limite_medio(type_):
    values = series("normal", type_, 0, 24 * 3600)

    assert 0 <= min(values) and max(values) < LIMITS[type_][0]


@pytest.mark.parametrize("type_", MEASUREMENT_TYPES)
def test_flood_solo_pasa_el_limite_alto_en_lluvia_y_nivel_de_agua(type_):
    medium, high = LIMITS[type_]
    values = series("flood", type_, 0, FLOOD_END)

    assert min(values) >= 0
    if type_ in ("rain", "water_level"):
        assert max(values) > high
    else:
        assert max(values) < medium


@pytest.mark.parametrize("type_", MEASUREMENT_TYPES)
def test_flood_empieza_normal_y_termina_con_10_minutos_normales(type_):
    medium, _ = LIMITS[type_]

    assert max(series("flood", type_, 0, 120)) < medium
    assert max(series("flood", type_, FLOOD_END, FLOOD_END + 3600)) < medium


@pytest.mark.parametrize("type_", FLOOD_PEAKS)
def test_flood_cambia_sin_saltos_bruscos(type_):
    values = series("flood", type_, 0, FLOOD_END + 60)
    biggest_jump = max(abs(after - before) for before, after in zip(values, values[1:]))

    # El cambio completo toma uno o dos minutos: entre dos lecturas solo se ve una parte pequeña.
    assert biggest_jump < 0.15 * (FLOOD_PEAKS[type_] - NORMAL_VALUES[type_])


def test_un_escenario_desconocido_da_un_error_claro():
    with pytest.raises(ValueError, match="Escenario inválido: 'otro'. Use normal, flood"):
        scenario_value("otro", "rain", 0, random.Random(42))
