from simulator.engine import SensorSimulator, SimulationOptions, sensors_for_points
from simulator.signals import DEFAULT_THRESHOLDS


def simulator(publish, logs):
    options = SimulationOptions(sensors=sensors_for_points(["point-1"]), mode="green")
    return SensorSimulator(options, DEFAULT_THRESHOLDS, publish, log=logs.append)


def test_las_lecturas_perdidas_no_cuentan_como_publicadas():
    logs = []
    answers = iter([True, False, True, True, True])

    published = simulator(lambda topic, payload: next(answers), logs).tick()

    assert [reading.type for reading in published] == ["inclination", "soil_moisture", "rain", "water_level"]
    assert logs == []  # el aviso lo da BrokerConnection


def test_un_error_al_publicar_dice_que_la_lectura_se_perdio():
    logs = []

    def publish(topic, payload):
        raise ValueError("mensaje inválido")

    assert simulator(publish, logs).tick() == []
    assert len(logs) == 5
    assert all("Se perdió la lectura" in message for message in logs)
