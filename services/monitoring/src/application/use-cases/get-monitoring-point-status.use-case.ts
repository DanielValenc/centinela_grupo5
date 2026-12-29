import { Reading } from '../../domain/value-objects/reading';
import { ReadingRepositoryPort } from '../ports/reading.repository.port';

export interface MonitoringPointStatus {
  pointId: string;
  readings: Reading[];
}

export class GetMonitoringPointStatusUseCase {
  constructor(private readonly readings: ReadingRepositoryPort) {}

  async execute(pointId: string, limit: number): Promise<MonitoringPointStatus> {
    return { pointId, readings: await this.readings.findRecent(pointId, limit) };
  }
}
