export const MEASUREMENT_TYPES = ['inclination', 'crack', 'soil_moisture', 'rain', 'water_level'] as const;

export type MeasurementType = (typeof MEASUREMENT_TYPES)[number];

export function isMeasurementType(value: string): value is MeasurementType {
  return (MEASUREMENT_TYPES as readonly string[]).includes(value);
}
