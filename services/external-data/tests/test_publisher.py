import json

from app.infrastructure.messaging.rabbitmq_event_publisher import RabbitMqEventPublisher


class Connection:
    def __init__(self):
        self.sent, self.closed = [], 0

    def __call__(self, parameters):
        return self

    def channel(self):
        return self

    def confirm_delivery(self):
        pass

    def queue_declare(self, **options):
        assert options == {"queue": "ClimaYSismos", "durable": True}

    def basic_publish(self, **message):
        self.sent.append(message)

    def close(self):
        self.closed += 1


def test_publicador_envia_a_la_cola_y_cierra():
    connection = Connection()
    publisher = RabbitMqEventPublisher("amqp://a:b@host:5672", connect=connection)

    publisher.initialize()
    publisher.publish({"eventId": "1", "kind": "rainfall"})

    assert json.loads(connection.sent[0]["body"])["eventId"] == "1"
    assert connection.sent[0]["properties"].delivery_mode == 2
    assert connection.closed == 2
