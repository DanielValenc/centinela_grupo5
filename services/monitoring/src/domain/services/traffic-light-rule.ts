import { MEASUREMENT_TYPES } from '../value-objects/measurement-type';
import { Reading } from '../value-objects/reading';
import { TrafficLight } from '../value-objects/traffic-light';
import { TrafficLightThresholds } from '../value-objects/traffic-light-thresholds';

const SEVERITY: Record<TrafficLight, number> = {
  [TrafficLight.GREEN]: 0,
  [TrafficLight.YELLOW]: 1,
  [TrafficLight.RED]: 2,
};

export class TrafficLightRule {
  constructor(private readonly thresholds: TrafficLightThresholds) {
    for (const type of MEASUREMENT_TYPES) {
      const { yellow, red } = thresholds[type];
      if (!(yellow > 0 && red > yellow)) {
        throw new Error(`Invalid thresholds for ${type}: expected 0 < yellow < red`);
      }
    }
  }

  evaluateReading(reading: Pick<Reading, 'type' | 'value'>): TrafficLight {
    const { yellow, red } = this.thresholds[reading.type];
    // Sign only encodes direction (e.g. tilt), severity depends on magnitude.
    const magnitude = Math.abs(reading.value);

    if (magnitude >= red) return TrafficLight.RED;
    if (magnitude >= yellow) return TrafficLight.YELLOW;
    return TrafficLight.GREEN;
  }

  /** The point takes the worst status among the latest reading of each sensor. */
  evaluatePoint(readings: readonly Reading[]): TrafficLight {
    return latestPerSensor(readings)
      .map((reading) => this.evaluateReading(reading))
      .reduce(
        (worst, status) => (SEVERITY[status] > SEVERITY[worst] ? status : worst),
        TrafficLight.GREEN,
      );
  }
}

function latestPerSensor(readings: readonly Reading[]): Reading[] {
  const latest = new Map<string, Reading>();
  for (const reading of readings) {
    const current = latest.get(reading.sensorId);
    if (!current || reading.timestamp > current.timestamp) {
      latest.set(reading.sensorId, reading);
    }
  }
  return [...latest.values()];
}
