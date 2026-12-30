import { MeasurementType } from '../value-objects/measurement-type';
import { OverflowHeight } from '../value-objects/overflow-height';
import { Reading } from '../value-objects/reading';

const UNITS: Record<MeasurementType, string> = {
  inclination: 'deg',
  crack: 'mm',
  soil_moisture: '%',
  rain: 'mm',
  water_level: '%',
};

export class LecturaRegistrada {
  private constructor(
    readonly eventId: string,
    readonly pointId: string,
    readonly sensorId: string,
    readonly type: MeasurementType,
    readonly value: number,
    readonly unit: string,
    readonly deviation: number | null,
    readonly timestamp: string,
  ) {}

  static fromReading(eventId: string, reading: Reading, overflowHeight: OverflowHeight): LecturaRegistrada {
    const value = reading.type === 'water_level' ? overflowHeight.toPercentage(reading.value) : reading.value;

    return new LecturaRegistrada(
      eventId,
      reading.pointId,
      reading.sensorId,
      reading.type,
      value,
      UNITS[reading.type],
      null,
      reading.timestamp.toISOString(),
    );
  }
}
