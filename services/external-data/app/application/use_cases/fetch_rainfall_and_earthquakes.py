from app.domain.events.clima_y_sismos import to_event
from app.domain.value_objects.stale import mark_stale


class FetchRainfallAndEarthquakes:
    def __init__(self, rain_source, quake_source, rainfall, earthquakes, pending):
        self._feeds = ((rain_source, rainfall), (quake_source, earthquakes))
        self._pending = pending

    def execute(self) -> None:
        # Si una fuente falla, la otra se procesa igual.
        failures = []
        for source, repository in self._feeds:
            try:
                self._collect(source, repository)
            except Exception as error:
                failures.append(f"{type(source).__name__}: {error}")
        if failures:
            raise RuntimeError("Consulta incompleta. " + "; ".join(failures))

    def _collect(self, source, repository) -> None:
        try:
            items = source.fetch()
            if not items:
                raise ValueError("Sin observaciones")
        except Exception:
            previous = repository.latest()
            if previous is None:
                raise
            self._pending.add([to_event(mark_stale(previous))])
            return
        # IA recibe lo nuevo y lo corregido. La primera vez, y sin novedades, la última observación:
        # si ya salió, el repositorio de pendientes la descarta por su eventId.
        news = repository.unseen(items) if repository.latest() else []
        announce = sorted(news, key=lambda x: x.timestamp) or [max(items, key=lambda x: x.timestamp)]
        repository.save(items, [to_event(item) for item in announce])


class PublishPendingEvents:
    def __init__(self, pending, publisher):
        self._pending = pending
        self._publisher = publisher

    def execute(self) -> None:
        # Si un envío falla se corta aquí: ese evento y los siguientes esperan, en orden.
        for event in self._pending.pending():
            self._publisher.publish(event)
            self._pending.mark_sent(event["eventId"])
