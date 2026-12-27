import pytest

from app.infrastructure.sources import inamhi_rainfall_source as inamhi


HEADER = ";".join(inamhi.HEADER)


def csv(*rows):
    return "\n".join([HEADER, *rows]).encode("cp850")


def test_inamhi_lee_solo_la_estacion_y_omite_meses_sin_dato():
    content = csv("M0024;Iñaquito;-78,4877;-0,1783;2789;2019;79,7;;NA;-9999;0;1;1;1;1;1;1;1",
                  "M0001;Otra;-78;-1;100;2019;1;1;1;1;1;1;1;1;1;1;1;1")

    rows = inamhi.InamhiRainfallSource(get=lambda url, timeout: content).fetch()

    assert len(rows) == 9
    assert rows[0].value == 79.7 and rows[0].latitude == -0.1783
    assert rows[0].is_stale and not rows[0].is_estimate


@pytest.mark.parametrize("content", [
    b"<html></html>",
    csv(),
    csv("M0024;X;-78;-1;1;2019;-1;0;0;0;0;0;0;0;0;0;0;0"),
    csv("M0024;X;-78;-1;1;2019;1"),
])
def test_inamhi_rechaza_contenido_inesperado(content):
    with pytest.raises(ValueError):
        inamhi.parse(content)
