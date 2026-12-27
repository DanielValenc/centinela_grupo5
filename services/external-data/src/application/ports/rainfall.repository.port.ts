import type { Rainfall } from '../../domain/entities/rainfall';
export interface RainfallRepositoryPort {
  save(items: Rainfall[]): Promise<void>;
  latest(): Promise<Rainfall | undefined>;
}
