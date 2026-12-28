from app.domain.events.clima_y_sismos import to_event
from app.domain.value_objects.stale import mark_stale


class FetchRainfallAndEarthquakes:
    def __init__(self, rain_source, quake_source, rainfall, earthquakes, publisher):
        self._feeds = ((rain_source, rainfall), (quake_source, earthquakes))
        self._publisher = publisher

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
            self._publisher.publish(to_event(mark_stale(previous)))
            return
        previous = repository.latest()
        repository.save(items)
        # IA recibe todo lo ocurrido desde la consulta anterior. Sin novedades, la última observación.
        fresh = [x for x in items if previous and x.timestamp > previous.timestamp]
        for item in sorted(fresh, key=lambda x: x.timestamp) or [max(items, key=lambda x: x.timestamp)]:
            self._publisher.publish(to_event(item))
