from app.infrastructure.persistence import postgres_pending_event_repository as module


class Database:
    def __init__(self):
        self.queries, self.rows = [], []

    def __call__(self, **settings):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def cursor(self):
        return self

    def execute(self, sql, params=None):
        self.queries.append((sql, params))
        return self

    def executemany(self, sql, rows):
        self.queries.append((sql, rows))
        self.rows = rows

    def fetchall(self):
        return [(payload,) for _, payload in self.rows]


def test_guarda_lee_y_marca_como_enviado(monkeypatch):
    db = Database()
    monkeypatch.setattr(module.psycopg, "connect", db)
    repo = module.PostgresPendingEventRepository({})

    repo.initialize()
    repo.add([{"eventId": "1", "value": 3.3}])

    assert repo.pending() == [{"eventId": "1", "value": 3.3}]
    repo.mark_sent("1")
    assert db.queries[-1] == (module.MARK_SENT, ("1",))
    assert "ON CONFLICT (event_id) DO NOTHING" in db.queries[1][0]
