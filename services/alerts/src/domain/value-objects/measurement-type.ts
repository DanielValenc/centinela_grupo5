export const MEASUREMENT_TYPES = ['inclination', 'crack', 'soil_moisture', 'rain', 'water_level'] as const;

export type MeasurementType = (typeof MEASUREMENT_TYPES)[number];

/** Unit of each type in LecturaRegistrada. The water level is a percentage of the overflow height. */
export const MEASUREMENT_UNITS: Record<MeasurementType, string> = {
  inclination: 'deg',
  crack: 'mm',
  soil_moisture: '%',
  rain: 'mm',
  water_level: '%',
};

export function isMeasurementType(value: string): value is MeasurementType {
  return (MEASUREMENT_TYPES as readonly string[]).includes(value);
}
