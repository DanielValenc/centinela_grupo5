from dataclasses import replace
from datetime import datetime, timezone

from app.domain.entities.earthquake import Earthquake
from app.infrastructure.persistence import postgres_earthquake_repository as module

WHEN = datetime(2026, 12, 15, tzinfo=timezone.utc)


class Database:
    def __init__(self, row=None):
        self.row, self.queries, self.rows = row, [], []

    def __call__(self, **settings):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def cursor(self):
        return self

    def execute(self, sql, params=None):
        self.queries.append(sql)
        return self

    def executemany(self, sql, rows):
        self.queries.append(sql)
        if "pending_event" in sql:
            self.events = rows
        else:
            self.rows = rows

    def fetchall(self):
        return [self.row] if self.row else []

    def fetchone(self):
        return self.row


def test_guarda_y_recupera(monkeypatch):
    item = Earthquake("igepn1", 1.0, 2.0, 3.0, 4.0, WHEN)
    db = Database(("igepn1", 1.0, 2.0, 3.0, 4.0, WHEN))
    monkeypatch.setattr(module.psycopg, "connect", db)
    repo = module.PostgresEarthquakeRepository({})

    repo.initialize()
    repo.save([item])

    assert repo.latest() == item
    assert "CREATE TABLE" in db.queries[0] and "CREATE SCHEMA" not in db.queries[0]
    assert len(db.rows) == 1
    db.row = None
    assert repo.latest() is None


def test_guarda_los_eventos_en_la_misma_transaccion(monkeypatch):
    db, connections = Database(), []
    monkeypatch.setattr(module.psycopg, "connect", lambda **s: connections.append(1) or db)

    module.PostgresEarthquakeRepository({}).save([Earthquake("igepn1", 1.0, 2.0, 3.0, 4.0, WHEN)], [{"eventId": "1"}])

    assert len(connections) == 1 and db.events[0][0] == "1"


def test_distingue_lo_guardado_de_lo_corregido(monkeypatch):
    item = Earthquake("igepn1", 1.0, 2.0, 3.0, 4.0, WHEN)
    db = Database(("igepn1", 1.0, 2.0, 3.0, 4.0, WHEN))
    monkeypatch.setattr(module.psycopg, "connect", db)
    repo = module.PostgresEarthquakeRepository({})

    assert repo.unseen([item]) == []
    assert repo.unseen([replace(item, value=3.5)]) == [replace(item, value=3.5)]
    db.row = None
    assert repo.unseen([item]) == [item]
