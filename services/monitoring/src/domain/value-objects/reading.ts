import { isMeasurementType, MeasurementType } from './measurement-type';

export class InvalidReadingError extends Error {}

export interface ReadingProps {
  pointId: string;
  sensorId: string;
  type: string;
  value: number;
  timestamp: Date;
}

export class Reading {
  private constructor(
    readonly pointId: string,
    readonly sensorId: string,
    readonly type: MeasurementType,
    readonly value: number,
    readonly timestamp: Date,
  ) {}

  static create(props: ReadingProps): Reading {
    if (!props.pointId.trim()) throw new InvalidReadingError('pointId is required');
    if (!props.sensorId.trim()) throw new InvalidReadingError('sensorId is required');
    if (!isMeasurementType(props.type)) {
      throw new InvalidReadingError(`unknown measurement type "${props.type}"`);
    }
    if (!Number.isFinite(props.value)) throw new InvalidReadingError('value must be a finite number');
    if (Number.isNaN(props.timestamp.getTime())) throw new InvalidReadingError('timestamp is not a valid date');

    return new Reading(props.pointId, props.sensorId, props.type, props.value, props.timestamp);
  }
}
