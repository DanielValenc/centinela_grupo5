from enum import Enum


class MeasurementType(str, Enum):
    """Tipos de medición que llegan en LecturaRegistrada (contrato de eventos)."""

    INCLINATION = "inclination"
    CRACK = "crack"
    SOIL_MOISTURE = "soil_moisture"
    RAIN = "rain"
    WATER_LEVEL = "water_level"
