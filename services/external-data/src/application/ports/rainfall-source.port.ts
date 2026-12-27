import type { Rainfall } from '../../domain/entities/rainfall';
export interface RainfallSourcePort {
  fetch(): Promise<Rainfall[]>;
}
