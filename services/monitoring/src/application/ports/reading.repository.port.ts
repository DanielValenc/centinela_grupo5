import { Reading } from '../../domain/value-objects/reading';

export const READING_REPOSITORY = Symbol('ReadingRepositoryPort');

export interface ReadingRepositoryPort {
  save(reading: Reading): Promise<void>;
  findRecent(pointId: string, limit: number): Promise<Reading[]>;
}
