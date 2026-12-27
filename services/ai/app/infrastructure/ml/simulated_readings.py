"""Datos simulados para entrenar y probar la detección de anomalías.

Todavía no hay sensores reales, así que se simula cómo se comporta cada sensor:

- Una lectura NORMAL es la línea base de la vivienda más un poco de ruido.
- Una lectura ANÓMALA se aleja de la línea base mucho más que el ruido normal.

Cada ejemplo tiene dos números: `value` (lo que midió el sensor) y `deviation`
(la diferencia con la línea base de la vivienda), igual que en LecturaRegistrada.

Los rangos son valores de ejemplo para la maqueta, por validar con el equipo.
Las unidades son las del contrato de eventos y los límites de riesgo salen de
la página DDD: diseño técnico (por ejemplo, inclinación: 0,3 y 0,6 grados).
"""
from dataclasses import dataclass

import numpy as np

from app.domain.value_objects.measurement_type import MeasurementType


@dataclass(frozen=True)
class SensorProfile:
    unit: str
    baseline_range: tuple[float, float]  # línea base posible de una vivienda
    noise: float  # desviación estándar del ruido normal
    anomaly_range: tuple[float, float]  # cuánto se aleja una anomalía de la línea base
    physical_range: tuple[float, float]  # límites físicos del sensor
    signed: bool = False  # si la anomalía puede ser en ambos sentidos


PROFILES: dict[MeasurementType, SensorProfile] = {
    MeasurementType.INCLINATION: SensorProfile(
        unit="grados",
        baseline_range=(-0.15, 0.15),
        noise=0.02,
        anomaly_range=(0.15, 0.9),
        physical_range=(-90.0, 90.0),
        signed=True,
    ),
    MeasurementType.CRACK: SensorProfile(
        unit="mm",
        baseline_range=(0.0, 0.8),
        noise=0.04,
        anomaly_range=(0.5, 6.0),
        physical_range=(0.0, 50.0),
    ),
    MeasurementType.SOIL_MOISTURE: SensorProfile(
        unit="% de saturación",
        baseline_range=(15.0, 65.0),
        noise=2.0,
        anomaly_range=(15.0, 45.0),
        physical_range=(0.0, 100.0),
    ),
    MeasurementType.RAIN: SensorProfile(
        unit="mm acumulados en una hora",
        baseline_range=(0.0, 4.0),
        noise=0.7,
        anomaly_range=(10.0, 40.0),
        physical_range=(0.0, 200.0),
    ),
    MeasurementType.WATER_LEVEL: SensorProfile(
        unit="% de la altura de desborde",
        baseline_range=(3.0, 30.0),
        noise=1.5,
        anomaly_range=(20.0, 70.0),
        physical_range=(0.0, 150.0),
    ),
}


class SimulatedReadingGenerator:
    """Genera ejemplos normales y anómalos. Con la misma semilla da siempre lo mismo."""

    def __init__(self, seed: int = 42) -> None:
        self._rng = np.random.default_rng(seed)

    def normal(self, measurement_type: MeasurementType, count: int) -> np.ndarray:
        """Matriz de `count` filas con las columnas [value, deviation]."""
        profile = PROFILES[measurement_type]
        baseline = self._baseline(profile, count)
        value = baseline + self._rng.normal(0.0, profile.noise, count)
        return self._as_features(profile, value, baseline)

    def anomalous(self, measurement_type: MeasurementType, count: int) -> np.ndarray:
        """Matriz de `count` filas con las columnas [value, deviation]."""
        profile = PROFILES[measurement_type]
        baseline = self._baseline(profile, count)
        shift = self._rng.uniform(*profile.anomaly_range, count)
        if profile.signed:
            shift = shift * self._rng.choice((-1.0, 1.0), count)
        return self._as_features(profile, baseline + shift, baseline)

    def _baseline(self, profile: SensorProfile, count: int) -> np.ndarray:
        return self._rng.uniform(*profile.baseline_range, count)

    @staticmethod
    def _as_features(profile: SensorProfile, value: np.ndarray, baseline: np.ndarray) -> np.ndarray:
        value = np.clip(value, *profile.physical_range)
        return np.column_stack((value, value - baseline))
