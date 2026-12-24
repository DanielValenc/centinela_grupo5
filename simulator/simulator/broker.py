"""Conexión con el broker MQTT y avisos sobre su estado."""
import threading
from typing import Callable, Optional

import paho.mqtt.client as mqtt

# Motivos de rechazo que da paho, en palabras simples.
REJECTION_REASONS = {
    "Bad user name or password": "usuario o clave incorrectos",
    "Not authorized": "no autorizado, revisa el usuario y la clave",
}


class BrokerConnection:
    """Publica lecturas y avisa solo cuando cambia la situación, no en cada lectura.

    paho llama a los callbacks desde su propio hilo, por eso el estado usa un candado.
    """

    def __init__(
        self,
        username: str,
        password: str,
        log: Callable[[str], None],
        client: Optional[mqtt.Client] = None,
    ) -> None:
        self._log = log
        self._lock = threading.Lock()
        self._connected = False
        self._waiting = False
        self._lost = 0
        self._last_rejection: Optional[str] = None

        self._client = client or mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="centinela-simulator")
        self._client.username_pw_set(username, password)
        self._client.on_connect = self._on_connect
        self._client.on_disconnect = self._on_disconnect

    def start(self, host: str, port: int) -> None:
        # La conexión se reintenta sola, incluso si el broker aún no está listo.
        self._client.connect_async(host, port)
        self._client.loop_start()

    def stop(self) -> None:
        self._client.disconnect()
        self._client.loop_stop()

    def publish(self, topic: str, payload: str) -> bool:
        """Devuelve False si la lectura se perdió; True si se envió o quedó en espera."""
        rc = self._client.publish(topic, payload, qos=1).rc
        if rc == mqtt.MQTT_ERR_SUCCESS:
            return True
        # Con QoS 1, paho guarda el mensaje en memoria salvo que su cola esté llena.
        if rc == mqtt.MQTT_ERR_QUEUE_SIZE:
            self._notice_lost()
            return False
        self._notice_waiting()
        return True

    def _notice_waiting(self) -> None:
        with self._lock:
            # Si ya se conectó mientras se publicaba, la lectura sale enseguida.
            if self._waiting or self._connected:
                return
            self._waiting = True
            self._log("Sin conexión con el broker MQTT: las lecturas quedan en espera y se enviarán al conectarse")

    def _notice_lost(self) -> None:
        with self._lock:
            self._lost += 1
            if self._lost == 1:
                self._log("Lectura perdida: no hay más espacio para lecturas en espera. Se perderán las siguientes")

    def _on_connect(self, client, userdata, flags, reason_code, properties) -> None:
        with self._lock:
            if reason_code.is_failure:
                reason = REJECTION_REASONS.get(str(reason_code), str(reason_code))
                if reason != self._last_rejection:
                    self._last_rejection = reason
                    self._log(f"El broker MQTT rechazó la conexión: {reason}. Se seguirá reintentando")
                return

            message = "Conectado al broker MQTT"
            if self._waiting:
                message += "; se envían las lecturas en espera"
            if self._lost:
                message += f". Lecturas perdidas: {self._lost}"
            self._log(message)
            self._connected = True
            self._waiting = False
            self._lost = 0
            self._last_rejection = None

    def _on_disconnect(self, client, userdata, disconnect_flags, reason_code, properties) -> None:
        with self._lock:
            was_connected, self._connected = self._connected, False
            # Tras un rechazo o un cierre pedido por el simulador no hay nada que avisar.
            if was_connected and reason_code.is_failure:
                self._log("Se perdió la conexión con el broker MQTT. Se seguirá reintentando")
