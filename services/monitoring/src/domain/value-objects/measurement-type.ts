export const MEASUREMENT_TYPES = ['inclination', 'vibration', 'crack'] as const;

export type MeasurementType = (typeof MEASUREMENT_TYPES)[number];

export function isMeasurementType(value: string): value is MeasurementType {
  return (MEASUREMENT_TYPES as readonly string[]).includes(value);
}
