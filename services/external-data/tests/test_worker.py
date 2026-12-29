from app.infrastructure.scheduling import hourly_worker


class Step:
    def __init__(self, fail=False):
        self.fail, self.calls, self.saved = fail, 0, []

    def _run(self):
        self.calls += 1
        if self.fail:
            raise OSError("caído")

    initialize = execute = _run

    def fetch(self):
        self._run()
        return ["historial"]

    def save(self, items):
        self.saved.extend(items)


def test_worker_reintenta_pronto_si_no_hay_infraestructura():
    use_case = Step()
    worker = hourly_worker.HourlyWorker([Step(fail=True)], use_case, Step(), Step(), Step())

    assert worker.run_once() == hourly_worker.RETRY
    assert use_case.calls == 0


def test_worker_importa_el_historial_una_sola_vez():
    history, rainfall = Step(), Step()
    worker = hourly_worker.HourlyWorker([Step()], Step(fail=True), history, rainfall, Step())

    assert worker.run_once() == hourly_worker.HOUR
    worker.run_once()

    assert history.calls == 1 and rainfall.saved == ["historial"]


def test_worker_vuelve_a_intentar_el_historial_que_fallo():
    history = Step(fail=True)
    worker = hourly_worker.HourlyWorker([], Step(), history, Step(), Step())

    worker.run_once()
    worker.run_once()

    assert history.calls == 2


def test_worker_arranca_y_se_detiene():
    use_case = Step()
    worker = hourly_worker.HourlyWorker([], use_case, Step(), Step(), Step())

    worker.start()
    worker.stop()

    assert not worker._thread.is_alive()


def test_worker_sigue_vivo_si_no_puede_enviar_los_pendientes():
    send = Step(fail=True)
    worker = hourly_worker.HourlyWorker([], Step(), Step(), Step(), send)

    worker.send_pending()
    worker.send_pending()

    assert send.calls == 2


def test_worker_reintenta_el_envio_sin_repetir_la_consulta(monkeypatch):
    use_case, send, waits = Step(), Step(), []
    worker = hourly_worker.HourlyWorker([], use_case, Step(), Step(), send)
    monkeypatch.setattr(worker._stop, "wait", lambda delay: waits.append(delay) or len(waits) > 3)

    worker._loop()

    assert use_case.calls == 1 and send.calls == 3
    assert waits[1:] == [hourly_worker.RETRY] * 3
