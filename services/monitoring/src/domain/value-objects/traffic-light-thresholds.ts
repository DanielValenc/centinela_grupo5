import { MeasurementType } from './measurement-type';

/** Magnitudes from which a reading turns YELLOW or RED. */
export interface Threshold {
  yellow: number;
  red: number;
}

export type TrafficLightThresholds = Record<MeasurementType, Threshold>;
