import numpy as np
import pytest

from app.domain.value_objects.measurement_type import MeasurementType
from app.infrastructure.ml.simulated_readings import PROFILES, SimulatedReadingGenerator

TYPES = list(MeasurementType)


def test_hay_un_perfil_para_cada_tipo_de_medicion():
    assert set(PROFILES) == set(MeasurementType)


@pytest.mark.parametrize("measurement_type", TYPES)
def test_forma_de_los_datos(measurement_type):
    generator = SimulatedReadingGenerator(seed=1)

    assert generator.normal(measurement_type, 50).shape == (50, 2)
    assert generator.anomalous(measurement_type, 50).shape == (50, 2)


@pytest.mark.parametrize("measurement_type", TYPES)
def test_misma_semilla_da_los_mismos_datos(measurement_type):
    first = SimulatedReadingGenerator(seed=7).normal(measurement_type, 100)
    second = SimulatedReadingGenerator(seed=7).normal(measurement_type, 100)

    assert np.array_equal(first, second)


@pytest.mark.parametrize("measurement_type", TYPES)
def test_las_lecturas_respetan_los_limites_fisicos_del_sensor(measurement_type):
    low, high = PROFILES[measurement_type].physical_range
    generator = SimulatedReadingGenerator(seed=3)

    for data in (generator.normal(measurement_type, 500), generator.anomalous(measurement_type, 500)):
        assert data[:, 0].min() >= low
        assert data[:, 0].max() <= high


@pytest.mark.parametrize("measurement_type", TYPES)
def test_las_anomalias_se_alejan_de_la_linea_base_mas_que_las_normales(measurement_type):
    generator = SimulatedReadingGenerator(seed=5)

    normal_deviation = np.abs(generator.normal(measurement_type, 500)[:, 1])
    anomalous_deviation = np.abs(generator.anomalous(measurement_type, 500)[:, 1])

    assert anomalous_deviation.mean() > 3 * normal_deviation.mean()
