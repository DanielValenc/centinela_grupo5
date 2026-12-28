import logging
import threading
import time

HOUR = 3600
RETRY = 30

logger = logging.getLogger("uvicorn.error")


class HourlyWorker:
    """Consulta al arrancar y después cada hora, en un hilo aparte."""

    def __init__(self, adapters, use_case, history_source, rainfall):
        self._adapters = adapters  # los que necesitan preparar tablas o la cola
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
            logger.warning("Sin base de datos o mensajería, reintento en %s s: %s", RETRY, error)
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

    def _loop(self) -> None:
        delay = 0
        while not self._stop.wait(delay):
            started = time.monotonic()
            delay = max(1, self.run_once() - (time.monotonic() - started))
