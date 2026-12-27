from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Rainfall:
    source: str  # open_meteo | inamhi
    latitude: float
    longitude: float
    value: float  # milímetros
    timestamp: datetime
    is_estimate: bool
    is_stale: bool = False
