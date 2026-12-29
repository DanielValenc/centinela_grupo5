// From lowest to highest: the order is used to compare levels.
export const RISK_LEVELS = ['low', 'medium', 'high'] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export class InvalidRiskLevelError extends Error {}

export function parseRiskLevel(value: string): RiskLevel {
  const level = RISK_LEVELS.find((candidate) => candidate === value);
  if (!level) throw new InvalidRiskLevelError(`unknown risk level "${value}"`);
  return level;
}

/** Negative if a is lower than b, zero if they are equal, positive if a is higher. */
export function compareRiskLevels(a: RiskLevel, b: RiskLevel): number {
  return RISK_LEVELS.indexOf(a) - RISK_LEVELS.indexOf(b);
}
