import { randomUUID } from 'node:crypto';
import { LecturaRegistrada } from '../../domain/events/lectura-registrada.event';
import { OverflowHeight } from '../../domain/value-objects/overflow-height';
import { Reading, ReadingProps } from '../../domain/value-objects/reading';
import { EventPublisherPort } from '../ports/event-publisher.port';
import { LoggerPort } from '../ports/logger.port';
import { ReadingRepositoryPort } from '../ports/reading.repository.port';

export class IngestReadingUseCase {
  constructor(
    private readonly readings: ReadingRepositoryPort,
    private readonly events: EventPublisherPort,
    private readonly overflowHeight: OverflowHeight,
    private readonly logger: LoggerPort,
  ) {}

  async execute(command: ReadingProps): Promise<Reading> {
    const reading = Reading.create(command);
    await this.readings.save(reading);
    await this.publish(reading);
    return reading;
  }

  /** Never throws: the reading is already saved, so the caller must not treat it as discarded. */
  private async publish(reading: Reading): Promise<void> {
    const eventId = randomUUID();
    try {
      await this.events.publish('LecturaRegistrada', LecturaRegistrada.fromReading(eventId, reading, this.overflowHeight));
    } catch (error) {
      this.logger.error(
        `Reading saved but event not confirmed: eventId=${eventId} pointId=${reading.pointId} ` +
          `sensorId=${reading.sensorId} reason=${(error as Error).message}`,
      );
    }
  }
}
