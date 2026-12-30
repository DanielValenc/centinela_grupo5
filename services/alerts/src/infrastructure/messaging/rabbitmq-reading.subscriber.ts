import { Logger, OnModuleDestroy } from '@nestjs/common';
import { Channel, ChannelModel, connect, ConsumeMessage } from 'amqplib';
import { RabbitMqConfig } from '../config/alerts.config';

// Monitoring declares them too: with different options RabbitMQ would reject the second one.
const EXCHANGE = 'LecturaRegistrada';
const QUEUE = 'alerts.LecturaRegistrada';

export const RETRY_DELAY_MS = 5000;

/** If it returns, the message is confirmed. If it throws, the message goes back to the queue. */
export type RabbitMqMessageHandler = (content: Buffer, messageId?: string) => Promise<void>;

export class RabbitMqReadingSubscriber implements OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqReadingSubscriber.name);
  private connection?: ChannelModel;
  private subscription?: { channel: Channel; consumerTag: string };
  private retry?: NodeJS.Timeout;
  private inProgress: Promise<void> = Promise.resolve();
  private endPause?: () => void;
  private closing = false;

  constructor(private readonly config: RabbitMqConfig) {}

  subscribe(handler: RabbitMqMessageHandler): void {
    // Not awaited: the service has to start even if the broker is down.
    void this.open(handler);
  }

  async onModuleDestroy(): Promise<void> {
    this.closing = true;
    clearTimeout(this.retry);
    this.endPause?.();
    if (this.subscription) {
      const { channel, consumerTag } = this.subscription;
      await channel.cancel(consumerTag).catch(() => undefined);
    }
    // The message in progress is confirmed before the connection closes.
    await this.inProgress;
    await this.connection?.close().catch(() => undefined);
  }

  private async open(handler: RabbitMqMessageHandler): Promise<void> {
    let connection: ChannelModel | undefined;
    try {
      connection = await connect(this.config.url);
      const opened = connection;
      // Without an 'error' listener a lost connection would stop the whole process.
      opened.on('error', (error: Error) => this.logger.error(`RabbitMQ error: ${error.message}`));
      opened.on('close', () => this.reconnect(handler));
      if (this.closing) return await opened.close();
      this.connection = opened;

      const channel = await opened.createChannel();
      channel.on('error', (error: Error) => this.logger.error(`RabbitMQ channel error: ${error.message}`));
      channel.on('close', () => void opened.close().catch(() => undefined));
      await channel.assertExchange(EXCHANGE, 'fanout', { durable: true });
      await channel.assertQueue(QUEUE, { durable: true });
      await channel.bindQueue(QUEUE, EXCHANGE, '');
      // One at a time: it keeps the order, and a pause stops the whole queue.
      await channel.prefetch(1);
      const { consumerTag } = await channel.consume(QUEUE, (message) => this.receive(channel, message, handler), {
        noAck: false,
      });
      this.subscription = { channel, consumerTag };
      this.logger.log(`Listening to ${QUEUE}`);
    } catch (error) {
      if (!this.closing) this.logger.error(`RabbitMQ connection failed: ${(error as Error).message}`);
      // Once connected, closing triggers the 'close' listener, which schedules the retry.
      if (connection) await connection.close().catch(() => undefined);
      else this.reconnect(handler);
    }
  }

  private receive(channel: Channel, message: ConsumeMessage | null, handler: RabbitMqMessageHandler): void {
    if (!message) {
      // RabbitMQ cancelled the consumer, for example because the queue was deleted.
      this.logger.warn('RabbitMQ cancelled the consumer');
      void channel.close().catch(() => undefined);
      return;
    }
    // Chained: after a reconnection, the message of the old channel may still be in progress.
    this.inProgress = this.inProgress.then(() => this.process(channel, message, handler));
  }

  /** Never throws. */
  private async process(channel: Channel, message: ConsumeMessage, handler: RabbitMqMessageHandler): Promise<void> {
    // Not confirmed, so it goes back to the queue when the connection closes.
    if (this.closing) return;

    try {
      await handler(message.content, message.properties.messageId);
    } catch (error) {
      this.logger.error(`Message not processed, it goes back to the queue: ${(error as Error).message}`);
      await this.pause();
      this.settle(() => channel.nack(message, false, true));
      return;
    }
    this.settle(() => channel.ack(message));
  }

  private async pause(): Promise<void> {
    if (this.closing) return;
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, RETRY_DELAY_MS);
      this.endPause = () => {
        clearTimeout(timeout);
        resolve();
      };
    });
  }

  /** On a closed channel amqplib throws. RabbitMQ delivers that message again. */
  private settle(action: () => void): void {
    try {
      action();
    } catch (error) {
      this.logger.warn(`Message not confirmed, it will be delivered again: ${(error as Error).message}`);
    }
  }

  private reconnect(handler: RabbitMqMessageHandler): void {
    this.connection = undefined;
    this.subscription = undefined;
    if (this.closing) return;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => void this.open(handler), RETRY_DELAY_MS);
  }
}
