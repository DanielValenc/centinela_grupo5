import type { Earthquake } from '../../domain/entities/earthquake';
export interface EarthquakeSourcePort {
  fetch(): Promise<Earthquake[]>;
}
