import { Reading } from '../value-objects/reading';
import { TrafficLight } from '../value-objects/traffic-light';
import { TrafficLightThresholds } from '../value-objects/traffic-light-thresholds';
import { TrafficLightRule } from './traffic-light-rule';

const thresholds: TrafficLightThresholds = {
  inclination: { yellow: 0.3, red: 0.6 },
  vibration: { yellow: 5, red: 15 },
  crack: { yellow: 1, red: 5 },
};

function reading(
  sensorId: string,
  type: string,
  value: number,
  timestamp = '2026-12-14T10:00:00Z',
): Reading {
  return Reading.create({ pointId: 'point-1', sensorId, type, value, timestamp: new Date(timestamp) });
}

describe('TrafficLightRule', () => {
  const rule = new TrafficLightRule(thresholds);

  describe('evaluateReading', () => {
    it.each([
      [0.29, TrafficLight.GREEN],
      [0.3, TrafficLight.YELLOW],
      [0.45, TrafficLight.YELLOW],
      [0.6, TrafficLight.RED],
      [2, TrafficLight.RED],
    ])('inclination %p is %s', (value, expected) => {
      expect(rule.evaluateReading(reading('s1', 'inclination', value))).toBe(expected);
    });

    it('uses the magnitude of negative values', () => {
      expect(rule.evaluateReading(reading('s1', 'inclination', -0.7))).toBe(TrafficLight.RED);
    });

    it('applies the thresholds of each measurement type', () => {
      expect(rule.evaluateReading(reading('s1', 'vibration', 5))).toBe(TrafficLight.YELLOW);
      expect(rule.evaluateReading(reading('s2', 'crack', 5))).toBe(TrafficLight.RED);
      expect(rule.evaluateReading(reading('s3', 'crack', 0.5))).toBe(TrafficLight.GREEN);
    });
  });

  describe('evaluatePoint', () => {
    it('is GREEN without readings', () => {
      expect(rule.evaluatePoint([])).toBe(TrafficLight.GREEN);
    });

    it('takes the worst status among sensors', () => {
      const readings = [
        reading('s1', 'inclination', 0.1),
        reading('s2', 'vibration', 8),
        reading('s3', 'crack', 0.2),
      ];
      expect(rule.evaluatePoint(readings)).toBe(TrafficLight.YELLOW);
    });

    it('only considers the latest reading of each sensor', () => {
      const readings = [
        reading('s1', 'crack', 6, '2026-12-14T10:00:00Z'),
        reading('s1', 'crack', 0.4, '2026-12-14T11:00:00Z'),
      ];
      expect(rule.evaluatePoint(readings)).toBe(TrafficLight.GREEN);
    });
  });

  it.each([
    { yellow: 0.6, red: 0.3 },
    { yellow: 0.3, red: 0.3 },
    { yellow: 0, red: 0.6 },
  ])('rejects invalid thresholds %p', (inclination) => {
    expect(() => new TrafficLightRule({ ...thresholds, inclination })).toThrow();
  });
});
