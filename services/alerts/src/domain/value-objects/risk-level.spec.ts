import { compareRiskLevels, InvalidRiskLevelError, parseRiskLevel, RISK_LEVELS } from './risk-level';

describe('RiskLevel', () => {
  it('goes from low to high', () => {
    expect(RISK_LEVELS).toEqual(['low', 'medium', 'high']);
  });

  it.each(RISK_LEVELS)('accepts %s', (level) => {
    expect(parseRiskLevel(level)).toBe(level);
  });

  it.each(['', 'HIGH', 'red', 'alto'])('rejects "%s"', (value) => {
    expect(() => parseRiskLevel(value)).toThrow(InvalidRiskLevelError);
  });

  it('compares two levels', () => {
    expect(compareRiskLevels('low', 'medium')).toBeLessThan(0);
    expect(compareRiskLevels('high', 'medium')).toBeGreaterThan(0);
    expect(compareRiskLevels('low', 'high')).toBeLessThan(0);
    expect(compareRiskLevels('medium', 'medium')).toBe(0);
  });
});
