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

    def execute(self, sql):
        self.queries.append(sql)
        return self

    def executemany(self, sql, rows):
        self.queries.append(sql)
        self.rows = rows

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
