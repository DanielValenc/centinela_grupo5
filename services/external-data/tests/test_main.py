from app import main
from app.infrastructure.scheduling import hourly_worker


def test_configuracion_desde_el_entorno():
    env = {"POSTGRES_HOST": "h", "POSTGRES_DB": "d", "POSTGRES_USER": "u",
           "POSTGRES_PASSWORD": "p", "RABBITMQ_URL": "amqp://a:b@host:5672"}

    assert isinstance(main.build_worker(env), hourly_worker.HourlyWorker)
