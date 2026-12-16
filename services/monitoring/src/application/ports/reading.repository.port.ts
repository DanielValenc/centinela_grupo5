import { Reading } from '../../domain/value-objects/reading';

export const READING_REPOSITORY = Symbol('ReadingRepositoryPort');

export interface ReadingRepositoryPort {
  save(reading: Reading): Promise<void>;
  findLatestPerSensor(pointId: string): Promise<Reading[]>;
  findRecent(pointId: string, limit: number): Promise<Reading[]>;
}
