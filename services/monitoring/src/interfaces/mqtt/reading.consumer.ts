import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { IngestReadingUseCase } from '../../application/use-cases/ingest-reading.use-case';
import { ReadingProps } from '../../domain/value-objects/reading';
import { MqttReadingSubscriber } from '../../infrastructure/mqtt/mqtt-reading.subscriber';

export const READINGS_TOPIC_FILTER = 'centinela/points/+/readings';
const READINGS_TOPIC_PATTERN = /^centinela\/points\/([^/]+)\/readings$/;

export function readingsTopic(pointId: string): string {
  return `centinela/points/${pointId}/readings`;
}

@Injectable()
export class ReadingConsumer implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(ReadingConsumer.name);

  constructor(
    private readonly subscriber: MqttReadingSubscriber,
    private readonly ingestReading: IngestReadingUseCase,
  ) {}

  onApplicationBootstrap(): void {
    this.subscriber.subscribe(READINGS_TOPIC_FILTER, (topic, payload) => this.handle(topic, payload));
  }

  async onApplicationShutdown(): Promise<void> {
    await this.subscriber.close();
  }

  async handle(topic: string, payload: Buffer): Promise<void> {
    try {
      await this.ingestReading.execute(parseMessage(topic, payload));
    } catch (error) {
      this.logger.warn(`Reading discarded from ${topic}: ${(error as Error).message}`);
    }
  }
}

function parseMessage(topic: string, payload: Buffer): ReadingProps {
  const pointId = READINGS_TOPIC_PATTERN.exec(topic)?.[1];
  if (!pointId) throw new Error('topic does not identify a monitoring point');

  const message: unknown = JSON.parse(payload.toString());
  if (typeof message !== 'object' || message === null) throw new Error('payload must be a JSON object');

  const { sensorId, type, value, timestamp } = message as Record<string, unknown>;
  if (typeof sensorId !== 'string' || typeof type !== 'string' || typeof value !== 'number') {
    throw new Error('sensorId and type must be strings and value a number');
  }
  if (typeof timestamp !== 'string' && typeof timestamp !== 'number') {
    throw new Error('timestamp must be an ISO date or epoch milliseconds');
  }

  return { pointId, sensorId, type, value, timestamp: new Date(timestamp) };
}
