import json

import psycopg

CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS pending_event (
    event_id text PRIMARY KEY,
    position bigserial NOT NULL,
    payload text NOT NULL,
    sent_at timestamptz
)"""

# Las filas enviadas se conservan: así el mismo dato no vuelve a salir.
INSERT = "INSERT INTO pending_event (event_id, payload) VALUES (%s, %s) ON CONFLICT (event_id) DO NOTHING"

PENDING = "SELECT payload FROM pending_event WHERE sent_at IS NULL ORDER BY position"

MARK_SENT = "UPDATE pending_event SET sent_at = now() WHERE event_id = %s"


def add_events(cursor, events: list[dict]) -> None:
    """Registra eventos dentro de la transacción de quien llama."""
    cursor.executemany(INSERT, [(event["eventId"], json.dumps(event)) for event in events])


class PostgresPendingEventRepository:
    def __init__(self, connection_settings: dict):
        self._settings = connection_settings

    def initialize(self) -> None:
        with psycopg.connect(**self._settings) as db:
            db.execute(CREATE_TABLE)

    def add(self, events: list[dict]) -> None:
        with psycopg.connect(**self._settings) as db:
            add_events(db.cursor(), events)

    def pending(self) -> list[dict]:
        with psycopg.connect(**self._settings) as db:
            rows = db.execute(PENDING).fetchall()
        return [json.loads(payload) for (payload,) in rows]

    def mark_sent(self, event_id: str) -> None:
        with psycopg.connect(**self._settings) as db:
            db.execute(MARK_SENT, (event_id,))
