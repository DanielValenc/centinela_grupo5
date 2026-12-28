import socket
import threading

import paho.mqtt.client as mqtt
import pytest
from paho.mqtt.packettypes import PacketTypes
from paho.mqtt.reasoncodes import ReasonCode

from simulator.broker import BrokerConnection

PASSWORD = "s3cret-value"
ACCEPTED = "Success"
LOST_CONNECTION = ReasonCode(PacketTypes.DISCONNECT, "Unspecified error")


class Scenario:
    """Conexión con un cliente paho real, sin red."""

    def __init__(self):
        self.logs = []
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
        self.broker = BrokerConnection("sim-user", PASSWORD, self.logs.append, self.client)

    def answer(self, reason):
        self.client.on_connect(self.client, None, None, ReasonCode(PacketTypes.CONNACK, reason), None)

    def drop(self):
        self.client.on_disconnect(self.client, None, None, LOST_CONNECTION, None)


@pytest.fixture
def scenario():
    result = Scenario()
    yield result
    assert PASSWORD not in "\n".join(result.logs)


def test_lectura_en_espera_avisa_una_sola_vez(scenario):
    assert all(scenario.broker.publish("t", str(n)) for n in range(5))

    assert len(scenario.logs) == 1
    assert "en espera" in scenario.logs[0]
    assert "se enviarán al conectarse" in scenario.logs[0]


def test_lectura_perdida_avisa_una_vez_y_da_el_total_al_recuperarse(scenario):
    scenario.client.max_queued_messages_set(1)
    assert scenario.broker.publish("t", "1") is True
    assert scenario.broker.publish("t", "2") is False
    assert scenario.broker.publish("t", "3") is False
    assert len(scenario.logs) == 2
    assert "Lectura perdida" in scenario.logs[1]

    scenario.answer(ACCEPTED)

    assert "Lecturas perdidas: 2" in scenario.logs[2]


@pytest.mark.parametrize(
    ("reason", "expected"),
    [
        ("Bad user name or password", "usuario o clave incorrectos"),
        ("Not authorized", "no autorizado"),
        ("Server unavailable", "Server unavailable"),
    ],
)
def test_conexion_rechazada_dice_el_motivo_una_vez(scenario, reason, expected):
    for _ in range(3):
        scenario.answer(reason)
        scenario.drop()

    assert len(scenario.logs) == 1
    assert "rechazó la conexión" in scenario.logs[0]
    assert expected in scenario.logs[0]
    assert "conectado" not in scenario.logs[0].lower()


def test_conexion_aceptada(scenario):
    scenario.answer(ACCEPTED)

    assert scenario.logs == ["Conectado al broker MQTT"]


def test_cada_corte_avisa_al_empezar_y_al_recuperarse(scenario):
    scenario.answer(ACCEPTED)
    for _ in range(2):
        scenario.logs.clear()
        scenario.drop()
        for n in range(5):
            scenario.broker.publish("t", str(n))
        scenario.answer(ACCEPTED)

        assert len(scenario.logs) == 3
        assert "Se perdió la conexión" in scenario.logs[0]
        assert "en espera" in scenario.logs[1]
        assert "Conectado" in scenario.logs[2]


def read_packet(connection):
    header = connection.recv(1)
    length = shift = 0
    while True:
        byte = connection.recv(1)[0]
        length |= (byte & 0x7F) << shift
        shift += 7
        if not byte & 0x80:
            break
    body = b""
    while len(body) < length:
        body += connection.recv(length - len(body))
    return header[0] >> 4, body


def test_tras_un_rechazo_reintenta_y_envia_lo_que_estaba_en_espera():
    """Broker mínimo en localhost: rechaza la primera conexión y acepta la segunda."""
    logs, connects, received = [], [], []
    done = threading.Event()
    server = socket.create_server(("127.0.0.1", 0))
    server.settimeout(10)

    def serve():
        for code in (5, 0):
            connection, _ = server.accept()
            with connection:
                connection.settimeout(10)
                connects.append(read_packet(connection)[1])
                connection.sendall(bytes([0x20, 2, 0, code]))
                if code == 0:
                    received.append(read_packet(connection))
                    done.set()

    thread = threading.Thread(target=serve, daemon=True)
    broker = BrokerConnection("sim-user", PASSWORD, logs.append)
    broker.publish("tema", "lectura")
    thread.start()
    broker.start("127.0.0.1", server.getsockname()[1])
    try:
        assert done.wait(10)
    finally:
        broker.stop()
        thread.join(10)
        server.close()

    assert all(b"sim-user" in body and PASSWORD.encode() in body for body in connects)
    assert received[0][0] == 3  # PUBLISH
    assert received[0][1].endswith(b"lectura")
    assert "en espera" in logs[0]
    assert "rechazó la conexión" in logs[1]
    assert "Conectado" in logs[2]
    assert PASSWORD not in "\n".join(logs)
