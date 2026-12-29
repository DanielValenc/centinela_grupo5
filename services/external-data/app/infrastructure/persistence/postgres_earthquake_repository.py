import psycopg

from app.domain.entities.earthquake import Earthquake
from app.infrastructure.persistence.postgres_pending_event_repository import add_events

CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS earthquake (
    id text PRIMARY KEY,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    value double precision NOT NULL,
    depth_km double precision NOT NULL,
    observed_at timestamptz NOT NULL
)"""

# El IG-EPN revisa los sismos preliminares: se actualiza la misma fila.
UPSERT = """
INSERT INTO earthquake (id, latitude, longitude, value, depth_km, observed_at)
VALUES (%s, %s, %s, %s, %s, %s)
ON CONFLICT (id) DO UPDATE SET latitude = excluded.latitude, longitude = excluded.longitude,
    value = excluded.value, depth_km = excluded.depth_km, observed_at = excluded.observed_at"""

LATEST = """
SELECT id, latitude, longitude, value, depth_km, observed_at
FROM earthquake ORDER BY observed_at DESC LIMIT 1"""


BY_IDS = """
SELECT id, latitude, longitude, value, depth_km, observed_at
FROM earthquake WHERE id = ANY(%s)"""


class PostgresEarthquakeRepository:
    def __init__(self, connection_settings: dict):
        self._settings = connection_settings

    def initialize(self) -> None:
        with psycopg.connect(**self._settings) as db:
            db.execute(CREATE_TABLE)

    def save(self, items: list[Earthquake], events: list[dict] = ()) -> None:
        with psycopg.connect(**self._settings) as db:
            cursor = db.cursor()
            cursor.executemany(UPSERT, [
                (x.id, x.latitude, x.longitude, x.value, x.depth_km, x.timestamp) for x in items
            ])
            add_events(cursor, events)

    def unseen(self, items: list[Earthquake]) -> list[Earthquake]:
        with psycopg.connect(**self._settings) as db:
            rows = db.execute(BY_IDS, ([x.id for x in items],)).fetchall()
        stored = {row[0]: Earthquake(*row) for row in rows}
        return [x for x in items if stored.get(x.id) != x]

    def latest(self):
        with psycopg.connect(**self._settings) as db:
            row = db.execute(LATEST).fetchone()
        return Earthquake(*row) if row else None
