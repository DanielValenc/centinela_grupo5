import psycopg

from app.domain.entities.rainfall import Rainfall
from app.infrastructure.persistence.postgres_pending_event_repository import add_events

CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS rainfall (
    source text NOT NULL,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    observed_at timestamptz NOT NULL,
    value double precision NOT NULL,
    is_estimate boolean NOT NULL,
    is_stale boolean NOT NULL,
    PRIMARY KEY (source, latitude, longitude, observed_at)
)"""

UPSERT = """
INSERT INTO rainfall (source, latitude, longitude, observed_at, value, is_estimate, is_stale)
VALUES (%s, %s, %s, %s, %s, %s, %s)
ON CONFLICT (source, latitude, longitude, observed_at) DO UPDATE SET value = excluded.value"""

LATEST = """
SELECT source, latitude, longitude, value, observed_at, is_estimate, is_stale
FROM rainfall WHERE source = 'open_meteo' ORDER BY observed_at DESC LIMIT 1"""


STORED_VALUE = """
SELECT value FROM rainfall
WHERE source = %s AND latitude = %s AND longitude = %s AND observed_at = %s"""


class PostgresRainfallRepository:
    def __init__(self, connection_settings: dict):
        self._settings = connection_settings

    def initialize(self) -> None:
        with psycopg.connect(**self._settings) as db:
            db.execute(CREATE_TABLE)

    def save(self, items: list[Rainfall], events: list[dict] = ()) -> None:
        with psycopg.connect(**self._settings) as db:
            cursor = db.cursor()
            cursor.executemany(UPSERT, [
                (x.source, x.latitude, x.longitude, x.timestamp, x.value, x.is_estimate, x.is_stale)
                for x in items
            ])
            add_events(cursor, events)

    def unseen(self, items: list[Rainfall]) -> list[Rainfall]:
        with psycopg.connect(**self._settings) as db:
            return [x for x in items if db.execute(
                STORED_VALUE, (x.source, x.latitude, x.longitude, x.timestamp)).fetchone() != (x.value,)]

    def latest(self):
        with psycopg.connect(**self._settings) as db:
            row = db.execute(LATEST).fetchone()
        return Rainfall(*row) if row else None
