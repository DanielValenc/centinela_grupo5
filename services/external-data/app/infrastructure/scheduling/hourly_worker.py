import logging
import threading
import time

HOUR = 3600
RETRY = 30

logger = logging.getLogger("uvicorn.error")


class HourlyWorker:
    """Consulta al arrancar y después cada hora; envía los pendientes cada 30 s. En un hilo aparte."""

    def __init__(self, adapters, use_case, history_source, rainfall, publish_pending):
        self._adapters = adapters  # los que necesitan preparar tablas
        self._publish_pending = publish_pending
        self._use_case = use_case
        self._history_source = history_source
        self._rainfall = rainfall
        self._history_imported = False
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._loop, daemon=True)

    def start(self) -> None:
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        self._thread.join(timeout=5)

    def run_once(self) -> int:
        """Hace una consulta y devuelve los segundos hasta la siguiente."""
        try:
            for adapter in self._adapters:
                adapter.initialize()
        except Exception as error:
            logger.warning("Sin base de datos, reintento en %s s: %s", RETRY, error)
            return RETRY
        try:
            self._use_case.execute()
        except Exception as error:
            logger.warning("%s", error)
        if not self._history_imported:
            try:
                self._rainfall.save(self._history_source.fetch())
                self._history_imported = True
            except Exception as error:
                logger.warning("INAMHI histórico no disponible: %s", error)
        return HOUR

    def send_pending(self) -> None:
        try:
            self._publish_pending.execute()
        except Exception as error:
            logger.warning("Eventos sin enviar, reintento en %s s: %r", RETRY, error)

    def _loop(self) -> None:
        delay, next_query = 0, time.monotonic()
        while not self._stop.wait(delay):
            if time.monotonic() >= next_query:
                started = time.monotonic()
                next_query = started + self.run_once()
            self.send_pending()
            delay = max(1, min(RETRY, next_query - time.monotonic()))
