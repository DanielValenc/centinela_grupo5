from simulator.main import load_config


def test_load_config_usa_variables_de_entorno(monkeypatch):
    monkeypatch.setenv("MQTT_HOST", "mosquitto")
    monkeypatch.setenv("MQTT_PORT", "1884")

    config = load_config()

    assert config.host == "mosquitto"
    assert config.port == 1884
