import os
from dataclasses import dataclass

import paho.mqtt.client as mqtt


@dataclass(frozen=True)
class Config:
    host: str
    port: int


def load_config() -> Config:
    return Config(
        host=os.getenv("MQTT_HOST", "localhost"),
        port=int(os.getenv("MQTT_PORT", "1883")),
    )


def on_connect(client, userdata, flags, reason_code, properties):
    print(f"Simulador conectado al broker MQTT (codigo: {reason_code})", flush=True)


def publish(client: mqtt.Client) -> None:
    # Pendiente: definir tópico y contenido de las lecturas.
    pass


def main() -> None:
    config = load_config()
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="testigo-simulator")
    client.on_connect = on_connect
    client.connect_async(config.host, config.port)
    client.loop_forever(retry_first_connection=True)


if __name__ == "__main__":
    main()
