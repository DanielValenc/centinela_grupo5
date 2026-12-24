"""El simulador arma los mismos mensajes que los ejemplos compartidos con Monitoreo."""
import json
from datetime import datetime
from pathlib import Path

import pytest

from simulator.readings import Reading, to_payload

EXAMPLES_DIR = Path(__file__).resolve().parents[2] / "contracts" / "readings" / "examples"
EXAMPLE_FILES = sorted(EXAMPLES_DIR.glob("*.json"))


def test_existen_los_ejemplos_de_inclinacion_y_fisura():
    assert {"inclination.json", "crack.json"} <= {path.name for path in EXAMPLE_FILES}


@pytest.mark.parametrize("path", EXAMPLE_FILES, ids=lambda path: path.name)
def test_el_simulador_arma_el_mismo_mensaje_que_el_ejemplo(path):
    example = json.loads(path.read_text(encoding="utf-8"))
    reading = Reading(
        point_id="point-1",
        sensor_id=example["sensorId"],
        type=example["type"],
        value=example["value"],
        timestamp=datetime.fromisoformat(example["timestamp"]),
    )

    assert example["type"] == path.stem
    assert json.loads(to_payload(reading)) == example
