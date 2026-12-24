"""El simulador arma los mismos mensajes que los ejemplos compartidos con Monitoreo."""
import json
from datetime import datetime
from pathlib import Path

import pytest

from simulator.readings import MEASUREMENT_TYPES, Reading, to_payload

EXAMPLES_DIR = Path(__file__).resolve().parents[2] / "contracts" / "readings" / "examples"
EXAMPLE_FILES = sorted(EXAMPLES_DIR.glob("*.json"))


def test_hay_exactamente_un_ejemplo_por_tipo():
    assert [path.name for path in EXAMPLE_FILES] == sorted(f"{type_}.json" for type_ in MEASUREMENT_TYPES)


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
