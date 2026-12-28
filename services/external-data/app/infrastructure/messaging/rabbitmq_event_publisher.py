import json

import pika

QUEUE = "ClimaYSismos"


class RabbitMqEventPublisher:
    """Se conecta en cada envío: es uno por hora y así no hay conexiones caídas que recuperar."""

    def __init__(self, url: str, connect=pika.BlockingConnection):
        self._parameters = pika.URLParameters(url)
        self._connect = connect

    def initialize(self) -> None:
        self._with_channel(lambda channel: None)

    def publish(self, event: dict) -> None:
        self._with_channel(lambda channel: channel.basic_publish(
            exchange="",
            routing_key=QUEUE,
            body=json.dumps(event).encode(),
            properties=pika.BasicProperties(
                content_type="application/json", delivery_mode=2,
                type=QUEUE, message_id=event["eventId"],
            ),
            mandatory=True,
        ))

    def _with_channel(self, work) -> None:
        connection = self._connect(self._parameters)
        try:
            channel = connection.channel()
            channel.confirm_delivery()
            channel.queue_declare(queue=QUEUE, durable=True)
            work(channel)
        finally:
            connection.close()
