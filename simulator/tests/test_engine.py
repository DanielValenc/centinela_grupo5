import random

from simulator.engine import SensorSimulator, SimulationOptions, sensors_for_points


def simulator(publish, logs):
    options = SimulationOptions(sensors=sensors_for_points(["point-1"]))
    return SensorSimulator(options, publish, log=logs.append)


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


def flood_values(seconds, seed=42):
    """Valores de cada ronda, con un reloj falso que marca esos segundos."""
    now = [0]
    options = SimulationOptions(sensors=sensors_for_points(["point-1"]), scenario="flood")
    simulator = SensorSimulator(options, lambda *_: True, rng=random.Random(seed), clock=lambda: now[0])
    rounds = []
    for second in seconds:
        now[0] = second
        rounds.append({reading.type: reading.value for reading in simulator.tick()})
    return rounds


def test_el_avance_depende_del_tiempo_y_no_de_las_rondas():
    # El reloj no empieza en cero: cuenta desde la primera ronda.
    start, peak, end = flood_values([1000, 1270, 1400])

    assert start["rain"] < 20 and end["rain"] < 20
    assert peak["rain"] > 28 and peak["water_level"] > 1.4
    assert all(values["rain"] < 20 for values in flood_values([1000] * 300))


def test_la_misma_semilla_da_la_misma_secuencia():
    seconds = range(0, 400, 2)

    assert flood_values(seconds) == flood_values(seconds)
    assert flood_values(seconds) != flood_values(seconds, seed=7)
