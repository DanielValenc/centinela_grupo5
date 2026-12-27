from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class Earthquake:
    id: str
    latitude: float
    longitude: float
    value: float  # magnitud
    depth_km: float
    timestamp: datetime
    is_stale: bool = False
    source: str = "igepn"
    is_estimate: bool = False
