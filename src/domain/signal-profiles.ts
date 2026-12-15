import { MeasurementType } from './reading';
import { Random, between, gaussian } from './rng';

export interface SignalProfile {
  /** Unidad del valor (solo documentación; el mensaje MQTT no la lleva). */
  unit: string;
  /** Valor típico de una lectura normal. */
  mean: number;
  /** Ruido normal del sensor. */
  stdDev: number;
  /** Cuánto se aleja de la media una lectura anómala. */
  anomalyOffset: { min: number; max: number };
}

/** Una lectura normal nunca se aleja más de NORMAL_LIMIT desviaciones de la media. */
export const NORMAL_LIMIT = 3;

/**
 * Perfiles de señal de la maqueta. Son valores de partida, no calibrados: se ajustan
 * cuando existan lecturas reales de los sensores.
 * Unidades: inclinación en grados (SCL3300), vibración en g (ADXL355 entrega aceleración)
 * y fisura en mm (desplazamiento).
 */
export const PROFILES: Record<MeasurementType, SignalProfile> = {
  inclinacion: { unit: '°', mean: 0.3, stdDev: 0.02, anomalyOffset: { min: 0.5, max: 2.0 } },
  vibracion: { unit: 'g', mean: 0.005, stdDev: 0.001, anomalyOffset: { min: 0.03, max: 0.1 } },
  fisura: { unit: 'mm', mean: 0.4, stdDev: 0.01, anomalyOffset: { min: 0.2, max: 1.0 } },
};

export function round(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function normalValue(type: MeasurementType, random: Random): number {
  const p = PROFILES[type];
  const limit = NORMAL_LIMIT * p.stdDev;
  const noise = Math.max(-limit, Math.min(limit, gaussian(random, 0, p.stdDev)));
  return round(p.mean + noise);
}

export function anomalousValue(type: MeasurementType, random: Random): number {
  const p = PROFILES[type];
  return round(p.mean + between(random, p.anomalyOffset.min, p.anomalyOffset.max));
}

/** Indica si un valor cae fuera del rango normal del perfil del tipo de medición. */
export function isOutOfNormalRange(type: MeasurementType, value: number): boolean {
  const p = PROFILES[type];
  return Math.abs(value - p.mean) > NORMAL_LIMIT * p.stdDev + 1e-9;
}
