import type { Stale } from '../value-objects/stale';

export type Rainfall = Stale & {
  kind: 'rainfall';
  source: 'open_meteo' | 'inamhi';
  latitude: number;
  longitude: number;
  value: number;
  isEstimate: boolean;
  timestamp: string;
};
