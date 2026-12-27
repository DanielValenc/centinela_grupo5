import math

import pytest

from app.domain.value_objects.anomaly_score import AnomalyScore, InvalidAnomalyScoreError
from app.domain.value_objects.measurement_type import MeasurementType
from app.domain.value_objects.reading import InvalidReadingError, Reading


def test_lectura_valida_con_diferencia():
    reading = Reading(MeasurementType.RAIN, value=12.5, deviation=3.0)

    assert reading.value == 12.5
    assert reading.deviation == 3.0


def test_la_diferencia_puede_estar_vacia_mientras_se_toma_la_linea_base():
    reading = Reading(MeasurementType.CRACK, value=0.4)

    assert reading.deviation is None


@pytest.mark.parametrize("bad_value", [math.nan, math.inf, -math.inf])
def test_rechaza_valores_que_no_son_numeros_finitos(bad_value):
    with pytest.raises(InvalidReadingError):
        Reading(MeasurementType.RAIN, value=bad_value)


@pytest.mark.parametrize("bad_deviation", [math.nan, math.inf])
def test_rechaza_diferencias_que_no_son_numeros_finitos(bad_deviation):
    with pytest.raises(InvalidReadingError):
        Reading(MeasurementType.RAIN, value=1.0, deviation=bad_deviation)


@pytest.mark.parametrize("value", [0.0, 0.5, 1.0])
def test_puntaje_valido_entre_0_y_1(value):
    assert AnomalyScore(value).value == value


@pytest.mark.parametrize("value", [-0.01, 1.01, math.nan, math.inf])
def test_puntaje_fuera_de_rango_se_rechaza(value):
    with pytest.raises(InvalidAnomalyScoreError):
        AnomalyScore(value)
