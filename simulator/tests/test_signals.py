import random

import pytest

from simulator.readings import MEASUREMENT_TYPES
from simulator.signals import BANDS, DEFAULT_THRESHOLDS, classify, value_in_band


def many_values(type_, band):
    rng = random.Random(42)
    return [value_in_band(type_, band, DEFAULT_THRESHOLDS, rng) for _ in range(5000)]


@pytest.mark.parametrize("type_", MEASUREMENT_TYPES)
@pytest.mark.parametrize("band", BANDS)
def test_cada_tipo_cae_en_la_banda_pedida(type_, band):
    assert {classify(type_, value, DEFAULT_THRESHOLDS) for value in many_values(type_, band)} == {band}


@pytest.mark.parametrize("band", BANDS)
def test_la_humedad_esta_entre_0_y_100(band):
    assert all(0 <= value <= 100 for value in many_values("soil_moisture", band))


def test_la_humedad_en_rojo_se_reparte_entre_su_limite_y_100():
    values = many_values("soil_moisture", "red")

    assert min(values) < 91
    assert max(values) > 99
    assert 94 < sum(values) / len(values) < 96
