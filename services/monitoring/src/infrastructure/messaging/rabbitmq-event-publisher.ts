import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ChannelModel, ConfirmChannel, connect } from 'amqplib';
import { EventName, EventPublisherPort, PublishableEvent } from '../../application/ports/event-publisher.port';
import { RabbitMqConfig } from '../config/monitoring.config';

/** Each consumer has its own queue, so every one of them receives its own copy. */
const TOPOLOGY: Record<EventName, string[]> = {
  LecturaRegistrada: ['alerts.LecturaRegistrada', 'ai.LecturaRegistrada'],
};

export const RETRY_DELAY_MS = 5000;
export const CONFIRM_TIMEOUT_MS = 5000;

export class RabbitMqEventPublisher implements EventPublisherPort, OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqEventPublisher.name);
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;
  private retry?: NodeJS.Timeout;
  private closing = false;

  constructor(private readonly config: RabbitMqConfig) {}

  onModuleInit(): void {
    // Not awaited: the service has to start and keep saving readings while the broker is down.
    void this.open();
  }

  async onModuleDestroy(): Promise<void> {
    this.closing = true;
    clearTimeout(this.retry);
    await this.connection?.close().catch(() => undefined);
  }

  async publish(name: EventName, event: PublishableEvent): Promise<void> {
    const channel = this.channel;
    if (!channel) throw new Error('RabbitMQ is not connected');

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('RabbitMQ did not confirm the event')), CONFIRM_TIMEOUT_MS);
      channel.publish(
        name,
        '',
        Buffer.from(JSON.stringify(event)),
        { persistent: true, contentType: 'application/json', messageId: event.eventId },
        (error) => {
          clearTimeout(timeout);
          if (error) reject(new Error('RabbitMQ rejected the event'));
          else resolve();
        },
      );
    });
  }

  private async open(): Promise<void> {
    let connection: ChannelModel | undefined;
    try {
      connection = await connect(this.config.url);
      const opened = connection;
      // Without an 'error' listener a lost connection would stop the whole process.
      opened.on('error', (error: Error) => this.logger.error(`RabbitMQ error: ${error.message}`));
      opened.on('close', () => this.reconnect());

      const channel = await opened.createConfirmChannel();
      channel.on('error', (error: Error) => this.logger.error(`RabbitMQ channel error: ${error.message}`));
      channel.on('close', () => {
        this.channel = undefined;
        void opened.close().catch(() => undefined);
      });
      await this.declare(channel);

      if (this.closing) return await opened.close();
      this.connection = opened;
      this.channel = channel;
      this.logger.log('Connected to RabbitMQ');
    } catch (error) {
      this.logger.error(`RabbitMQ connection failed: ${(error as Error).message}`);
      // Once connected, closing triggers the 'close' listener, which schedules the retry.
      if (connection) await connection.close().catch(() => undefined);
      else this.reconnect();
    }
  }

  private async declare(channel: ConfirmChannel): Promise<void> {
    for (const [exchange, queues] of Object.entries(TOPOLOGY)) {
      await channel.assertExchange(exchange, 'fanout', { durable: true });
      for (const queue of queues) {
        await channel.assertQueue(queue, { durable: true });
        await channel.bindQueue(queue, exchange, '');
      }
    }
  }

  private reconnect(): void {
    this.connection = undefined;
    this.channel = undefined;
    if (this.closing) return;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => void this.open(), RETRY_DELAY_MS);
  }
}
