import pytest

from simulator.main import load_config, main

ENV = {
    "MQTT_HOST": "mosquitto",
    "MQTT_PORT": "1884",
    "MQTT_USERNAME": "sim-user",
    "MQTT_PASSWORD": "s3cret-value",
}


def test_load_config_usa_variables_de_entorno(monkeypatch):
    for name, value in ENV.items():
        monkeypatch.setenv(name, value)

    config = load_config()

    assert config.host == "mosquitto"
    assert config.port == 1884
    assert config.username == "sim-user"
    assert config.password == "s3cret-value"


@pytest.mark.parametrize("name", ["MQTT_USERNAME", "MQTT_PASSWORD"])
@pytest.mark.parametrize("value", [None, "", "   "])
def test_usuario_y_clave_son_obligatorios(monkeypatch, name, value):
    for key, default in ENV.items():
        monkeypatch.setenv(key, default)
    if value is None:
        monkeypatch.delenv(name)
    else:
        monkeypatch.setenv(name, value)

    with pytest.raises(SystemExit) as error:
        main()

    assert name in str(error.value)
    assert "s3cret-value" not in str(error.value)


def test_la_clave_no_aparece_al_imprimir_la_configuracion():
    assert "s3cret-value" not in repr(load_config(ENV))


def test_el_escenario_por_defecto_es_normal():
    assert load_config(ENV).scenario == "normal"
    assert load_config({**ENV, "SIM_SCENARIO": "flood"}).scenario == "flood"


def test_un_escenario_desconocido_no_arranca(monkeypatch):
    for name, value in {**ENV, "SIM_SCENARIO": "otro"}.items():
        monkeypatch.setenv(name, value)

    with pytest.raises(SystemExit, match="Escenario inválido: 'otro'. Use normal, flood"):
        main()
