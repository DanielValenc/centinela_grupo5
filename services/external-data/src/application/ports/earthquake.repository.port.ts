import type { Earthquake } from '../../domain/entities/earthquake';
export interface EarthquakeRepositoryPort {
  save(items: Earthquake[]): Promise<void>;
  latest(): Promise<Earthquake | undefined>;
}
