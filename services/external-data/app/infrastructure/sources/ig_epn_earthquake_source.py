"""Scraping de la tabla de sismos del Instituto Geofísico (IG-EPN)."""
import re
from datetime import datetime, timezone

from parsel import Selector

from app.domain.entities.earthquake import Earthquake
from app.infrastructure.sources.http import download

URL = "https://apps2.igepn.edu.ec/sismos/index2.html"


def _coordinate(text: str, limit: int) -> float:
    value = float(re.sub(r"[°ºNSEWO\s]", "", text.upper()).replace(",", "."))
    if not -limit <= value <= limit:
        raise ValueError(f"Coordenada inválida: {text}")
    return -abs(value) if text.upper().endswith(("S", "W", "O")) else value


def parse(html: str) -> list[Earthquake]:
    events = {}
    for row in Selector(text=html).css("tr"):
        # La tabla de eventos está dentro de otra fila de la página.
        cells = row.xpath("./th | ./td")
        if cells.xpath(".//table"):
            continue
        fields = [" ".join(cell.xpath("string(.)").get().split()) for cell in cells]
        start = next((i for i, c in enumerate(fields) if re.fullmatch(r"igepn\w+", c, re.I)), None)
        if start is None:
            continue
        fields = fields[start:]
        if len(fields) != 12:
            raise ValueError(f"{fields[0]}: se esperaban 12 campos y llegaron {len(fields)}")
        identifier, magnitude, _, _, latitude, longitude, depth, _, _, _, utc, _ = fields
        events[identifier] = Earthquake(
            id=identifier,
            latitude=_coordinate(latitude, 90),
            longitude=_coordinate(longitude, 180),
            value=float(magnitude.replace(",", ".")),
            depth_km=float(depth.replace(",", ".")),
            timestamp=datetime.fromisoformat(utc).replace(tzinfo=timezone.utc),
        )
    if not events:
        raise ValueError("No se encontraron eventos en la tabla del IG-EPN")
    return list(events.values())


class IgEpnEarthquakeSource:
    def __init__(self, get=download):
        self._get = get

    def fetch(self) -> list[Earthquake]:
        return parse(self._get(URL).decode("utf-8", errors="replace"))
