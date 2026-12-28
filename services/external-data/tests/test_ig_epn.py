import pytest

from app.infrastructure.sources import ig_epn_earthquake_source as ig_epn


ROW = """<tr><td>1</td><td><a>igepn2026abc</a></td>
<td>3,3</td><td>MLv</td><td>2026-12-15 06:58:51</td>
<td>2.399° S</td><td>79.845° W</td><td>73.9</td><td>Guayas</td>
<td>Guayas</td><td>{}</td><td>2026-12-15 11:58:51</td><td></td></tr>"""


def test_ig_epn_tabla_anidada_y_revision():
    html = ("<table><tr><td><table>" + ROW.format("Preliminar")
            + ROW.format("Revisado") + "</table></td></tr></table>")

    quakes = ig_epn.IgEpnEarthquakeSource(get=lambda url: html.encode()).fetch()

    assert len(quakes) == 1
    assert (quakes[0].latitude, quakes[0].longitude) == (-2.399, -79.845)
    assert quakes[0].value == 3.3 and quakes[0].depth_km == 73.9
    assert quakes[0].timestamp.isoformat() == "2026-12-15T11:58:51+00:00"


@pytest.mark.parametrize("html", [
    "<html></html>",
    "<table><tr><td>igepn2026abc</td><td>3</td></tr></table>",
    "<table>" + ROW.format("x").replace("2.399° S", "99° S") + "</table>",
])
def test_ig_epn_rechaza_paginas_inesperadas(html):
    with pytest.raises(ValueError):
        ig_epn.parse(html)
