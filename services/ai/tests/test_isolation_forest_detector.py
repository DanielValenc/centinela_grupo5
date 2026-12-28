import numpy as np
import pytest

from app.application.ports.anomaly_detector import UnsupportedMeasurementError
from app.domain.value_objects.measurement_type import MeasurementType
from app.domain.value_objects.reading import Reading
from app.infrastructure.ml.isolation_forest_detector import IsolationForestAnomalyDetector
from app.infrastructure.ml.simulated_readings import SimulatedReadingGenerator

TYPES = list(MeasurementType)

# (valor, diferencia con la línea base) de una lectura típica y de una claramente anómala.
EXAMPLES = {
    MeasurementType.INCLINATION: ((0.02, 0.01), (0.7, 0.65)),
    MeasurementType.CRACK: ((0.3, 0.02), (5.0, 4.6)),
    MeasurementType.SOIL_MOISTURE: ((40.0, 0.5), (95.0, 50.0)),
    MeasurementType.RAIN: ((1.0, 0.2), (30.0, 28.0)),
    MeasurementType.WATER_LEVEL: ((12.0, 0.5), (70.0, 60.0)),
}


@pytest.fixture(scope="module")
def detector() -> IsolationForestAnomalyDetector:
    return IsolationForestAnomalyDetector.train()


@pytest.mark.parametrize("measurement_type", TYPES)
def test_una_lectura_tipica_es_normal(detector, measurement_type):
    (value, deviation), _ = EXAMPLES[measurement_type]

    result = detector.evaluate(Reading(measurement_type, value, deviation))

    assert result.is_anomaly is False


@pytest.mark.parametrize("measurement_type", TYPES)
def test_una_lectura_muy_alejada_de_lo_normal_es_anomala(detector, measurement_type):
    _, (value, deviation) = EXAMPLES[measurement_type]

    result = detector.evaluate(Reading(measurement_type, value, deviation))

    assert result.is_anomaly is True


@pytest.mark.parametrize("measurement_type", TYPES)
def test_la_anomalia_tiene_mayor_puntaje_que_la_lectura_normal(detector, measurement_type):
    normal, anomalous = EXAMPLES[measurement_type]

    normal_score = detector.evaluate(Reading(measurement_type, *normal)).score.value
    anomalous_score = detector.evaluate(Reading(measurement_type, *anomalous)).score.value

    assert anomalous_score > normal_score


@pytest.mark.parametrize("measurement_type", TYPES)
def test_el_puntaje_siempre_esta_entre_0_y_1(detector, measurement_type):
    for value, deviation in EXAMPLES[measurement_type]:
        score = detector.evaluate(Reading(measurement_type, value, deviation)).score.value

        assert 0.0 <= score <= 1.0


@pytest.mark.parametrize("measurement_type", TYPES)
def test_con_datos_nuevos_casi_no_hay_falsas_alarmas_y_detecta_las_anomalias(detector, measurement_type):
    """Usa otra semilla: son datos que el modelo no vio al entrenar."""
    new_data = SimulatedReadingGenerator(seed=999)
    normal = new_data.normal(measurement_type, 200)
    anomalous = new_data.anomalous(measurement_type, 200)

    false_alarms = np.mean([_is_anomaly(detector, measurement_type, row) for row in normal])
    detected = np.mean([_is_anomaly(detector, measurement_type, row) for row in anomalous])

    assert false_alarms <= 0.02
    assert detected >= 0.95


# Sin diferencia (la vivienda aún toma su línea base): solo se juzga el valor.
EXAMPLES_WITHOUT_BASELINE = {
    MeasurementType.INCLINATION: (0.05, 0.8),
    MeasurementType.CRACK: (0.3, 5.0),
    MeasurementType.SOIL_MOISTURE: (40.0, 99.0),
    MeasurementType.RAIN: (1.0, 30.0),
    MeasurementType.WATER_LEVEL: (12.0, 90.0),
}


@pytest.mark.parametrize("measurement_type", TYPES)
def test_sin_linea_base_detecta_valores_fuera_del_rango_normal(detector, measurement_type):
    normal_value, extreme_value = EXAMPLES_WITHOUT_BASELINE[measurement_type]

    normal = detector.evaluate(Reading(measurement_type, value=normal_value))
    extreme = detector.evaluate(Reading(measurement_type, value=extreme_value))

    assert normal.is_anomaly is False
    assert extreme.is_anomaly is True
    assert extreme.score.value > normal.score.value


def test_sin_modelo_para_lecturas_sin_linea_base_tambien_se_rechaza():
    detector_without_value_models = IsolationForestAnomalyDetector(models={}, value_only_models={})

    with pytest.raises(UnsupportedMeasurementError):
        detector_without_value_models.evaluate(Reading(MeasurementType.RAIN, value=1.0))


def test_entrenar_dos_veces_con_la_misma_semilla_da_el_mismo_puntaje():
    reading = Reading(MeasurementType.RAIN, value=18.0, deviation=14.0)

    first = IsolationForestAnomalyDetector.train(seed=11).evaluate(reading)
    second = IsolationForestAnomalyDetector.train(seed=11).evaluate(reading)

    assert first == second


def test_tipo_sin_modelo_se_rechaza():
    empty_detector = IsolationForestAnomalyDetector(models={})

    with pytest.raises(UnsupportedMeasurementError):
        empty_detector.evaluate(Reading(MeasurementType.RAIN, value=1.0))


def _is_anomaly(detector, measurement_type, row) -> bool:
    return detector.evaluate(Reading(measurement_type, float(row[0]), float(row[1]))).is_anomaly
