import { Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ProcessedEventRepositoryPort } from '../../application/ports/processed-event.repository.port';
import { UpdateRiskLevelCommand, UpdateRiskLevelUseCase } from '../../application/use-cases/update-risk-level.use-case';
import { isMeasurementType, MEASUREMENT_UNITS } from '../../domain/value-objects/measurement-type';
import { RabbitMqReadingSubscriber } from '../../infrastructure/messaging/rabbitmq-reading.subscriber';

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const UTC_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|\+00:00)$/;

export class ReadingConsumer implements OnApplicationBootstrap {
  private readonly logger = new Logger(ReadingConsumer.name);

  constructor(
    private readonly subscriber: RabbitMqReadingSubscriber,
    private readonly processedEvents: ProcessedEventRepositoryPort,
    private readonly updateRiskLevel: UpdateRiskLevelUseCase,
  ) {}

  /** Runs after every onModuleInit, so the table already exists. */
  onApplicationBootstrap(): void {
    this.subscriber.subscribe((content, messageId) => this.handle(content, messageId));
  }

  /** If it returns, the message is done, even when discarded. If it throws, it has to be delivered again. */
  async handle(content: Buffer, messageId?: string): Promise<void> {
    let command: UpdateRiskLevelCommand;
    try {
      command = parseMessage(content);
    } catch (error) {
      this.logger.warn(`Event discarded: messageId=${messageId ?? 'none'} reason=${(error as Error).message}`);
      return;
    }

    await this.processedEvents.runOnce(command.eventId, () => this.updateRiskLevel.execute(command));
  }
}

function parseMessage(content: Buffer): UpdateRiskLevelCommand {
  const message: unknown = JSON.parse(content.toString());
  if (typeof message !== 'object' || message === null) throw new Error('payload must be a JSON object');

  const { eventId, pointId, sensorId, type, value, unit, deviation, timestamp } = message as Record<string, unknown>;
  if (typeof eventId !== 'string' || !UUID_PATTERN.test(eventId)) throw new Error('eventId must be a UUID');
  if (typeof pointId !== 'string' || !pointId.trim()) throw new Error('pointId is required');
  if (typeof sensorId !== 'string' || !sensorId.trim()) throw new Error('sensorId is required');
  if (typeof type !== 'string' || !isMeasurementType(type)) throw new Error('unknown measurement type');
  if (!isFiniteNumber(value)) throw new Error('value must be a finite number');
  if (unit !== MEASUREMENT_UNITS[type]) throw new Error(`unit of ${type} must be ${MEASUREMENT_UNITS[type]}`);
  if (deviation !== null && !isFiniteNumber(deviation)) throw new Error('deviation must be a finite number or null');

  return { eventId, pointId, sensorId, type, value, unit, deviation, timestamp: parseTimestamp(timestamp) };
}

function isFiniteNumber(value: unknown): value is number {
  return Number.isFinite(value);
}

function parseTimestamp(value: unknown): Date {
  if (typeof value === 'string' && UTC_DATE_PATTERN.test(value)) {
    const date = new Date(value);
    // Date turns February 30 into March 2, so the result has to match the original text.
    if (!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 19) === value.slice(0, 19)) return date;
  }
  throw new Error('timestamp must be a valid ISO date in UTC');
}
