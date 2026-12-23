import pytest

from simulator.readings import readings_topic


def test_topico_de_lecturas():
    assert readings_topic("point-1") == "centinela/points/point-1/readings"


@pytest.mark.parametrize("point_id", ["", "a/b", "+", "#"])
def test_topico_rechaza_identificadores_invalidos(point_id):
    with pytest.raises(ValueError):
        readings_topic(point_id)
