import { isMeasurementType, MEASUREMENT_TYPES, MEASUREMENT_UNITS } from './measurement-type';

describe('MeasurementType', () => {
  it('has the units of the contract', () => {
    expect(MEASUREMENT_UNITS).toEqual({
      inclination: 'deg',
      crack: 'mm',
      soil_moisture: '%',
      rain: 'mm',
      water_level: '%',
    });
  });

  it.each(MEASUREMENT_TYPES)('accepts %s', (type) => {
    expect(isMeasurementType(type)).toBe(true);
  });

  it.each(['', 'vibration', 'CRACK', 'constructor'])('rejects "%s"', (type) => {
    expect(isMeasurementType(type)).toBe(false);
  });
});
