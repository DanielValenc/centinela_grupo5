import { Reading, ReadingProps } from '../../domain/value-objects/reading';
import { ReadingRepositoryPort } from '../ports/reading.repository.port';

export class IngestReadingUseCase {
  constructor(private readonly readings: ReadingRepositoryPort) {}

  async execute(command: ReadingProps): Promise<Reading> {
    const reading = Reading.create(command);
    await this.readings.save(reading);
    return reading;
  }
}
