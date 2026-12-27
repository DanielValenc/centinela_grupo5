import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client() -> TestClient:
    # `with` ejecuta el arranque de la app, que entrena los modelos.
    with TestClient(app) as test_client:
        yield test_client


def test_lectura_normal_responde_que_no_es_anomalia(client):
    response = client.post("/anomalies/evaluate", json={"type": "rain", "value": 1.0, "deviation": 0.2})

    assert response.status_code == 200
    body = response.json()
    assert body["type"] == "rain"
    assert body["isAnomaly"] is False
    assert 0.0 <= body["anomalyScore"] <= 1.0


def test_lectura_anomala_responde_anomalia_con_puntaje_mayor(client):
    normal = client.post("/anomalies/evaluate", json={"type": "soil_moisture", "value": 40.0, "deviation": 0.5}).json()
    anomalous = client.post(
        "/anomalies/evaluate", json={"type": "soil_moisture", "value": 95.0, "deviation": 50.0}
    ).json()

    assert anomalous["isAnomaly"] is True
    assert anomalous["anomalyScore"] > normal["anomalyScore"]


def test_la_respuesta_usa_los_nombres_del_contrato(client):
    response = client.post("/anomalies/evaluate", json={"type": "crack", "value": 0.3, "deviation": 0.02})

    assert set(response.json()) == {"type", "isAnomaly", "anomalyScore"}


def test_la_diferencia_es_opcional(client):
    response = client.post("/anomalies/evaluate", json={"type": "water_level", "value": 12.0})

    assert response.status_code == 200
    assert response.json()["isAnomaly"] is False


@pytest.mark.parametrize(
    "body",
    [
        {"type": "vibration", "value": 1.0},  # tipo que no existe en Centinela
        {"type": "rain"},  # falta el valor
        {"type": "rain", "value": "mucho"},  # el valor no es un número
        {"value": 1.0},  # falta el tipo
    ],
)
def test_peticiones_invalidas_responden_422(client, body):
    response = client.post("/anomalies/evaluate", json=body)

    assert response.status_code == 422
