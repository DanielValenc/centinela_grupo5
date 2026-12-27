import type { Stale } from '../value-objects/stale';

export type Earthquake = Stale & {
  id: string;
  kind: 'earthquake';
  source: 'igepn';
  latitude: number;
  longitude: number;
  value: number;
  depthKm: number;
  isEstimate: false;
  timestamp: string;
};
