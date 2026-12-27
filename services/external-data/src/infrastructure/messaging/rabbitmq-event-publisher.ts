import { connect, type ConfirmChannel } from 'amqplib';
import type { EventPublisherPort } from '../../application/ports/event-publisher.port';
import type { ClimaYSismos } from '../../domain/events/clima-y-sismos.event';

const queue = 'ClimaYSismos';

// Se conecta en cada envío: es uno por hora y así no hay conexiones caídas que recuperar.
export class RabbitMqEventPublisher implements EventPublisherPort {
  constructor(private url: string) {}

  private async withChannel(work: (channel: ConfirmChannel) => Promise<void> | void) {
    const connection = await connect(this.url, { timeout: 10000 });
    connection.on('error', () => {}); // el fallo llega por la operación en curso
    try {
      const channel = await connection.createConfirmChannel();
      channel.on('error', () => {});
      await channel.assertQueue(queue, { durable: true });
      await work(channel);
      await channel.waitForConfirms();
    } finally {
      await connection.close();
    }
  }

  initialize() {
    return this.withChannel(() => {});
  }

  publish(event: ClimaYSismos) {
    return this.withChannel(channel => {
      channel.sendToQueue(queue, Buffer.from(JSON.stringify(event)), {
        contentType: 'application/json', persistent: true, type: queue, messageId: event.eventId,
      });
    });
  }
}
