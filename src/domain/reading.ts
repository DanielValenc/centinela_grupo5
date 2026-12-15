/** Tipos de medición de Monitoreo (DDD: MeasurementType). */
export const MEASUREMENT_TYPES = ['inclinacion', 'vibracion', 'fisura'] as const;
export type MeasurementType = (typeof MEASUREMENT_TYPES)[number];

/**
 * Lectura que publica un sensor (DDD: Reading).
 * Es el cuerpo del mensaje MQTT: identificador del sensor, tipo de medición, valor y fecha.
 */
export interface Reading {
  sensorId: string;
  measurementType: MeasurementType;
  value: number;
  /** Fecha y hora en ISO 8601, UTC. */
  timestamp: string;
}

/** Identificador de sensor apto para usarse dentro de un tópico MQTT. */
export const SENSOR_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

/** Filtro al que se suscribe Monitoreo para recibir las lecturas de todos los sensores. */
export const TOPIC_FILTER = 'testigo/sensores/+/lecturas';

export function readingTopic(sensorId: string): string {
  if (!SENSOR_ID_PATTERN.test(sensorId)) {
    throw new Error(`Identificador de sensor inválido: "${sensorId}"`);
  }
  return `testigo/sensores/${sensorId}/lecturas`;
}

export function isMeasurementType(value: unknown): value is MeasurementType {
  return typeof value === 'string' && (MEASUREMENT_TYPES as readonly string[]).includes(value);
}

export function isValidReading(candidate: unknown): candidate is Reading {
  if (typeof candidate !== 'object' || candidate === null) return false;
  const r = candidate as Record<string, unknown>;
  return (
    typeof r.sensorId === 'string' &&
    SENSOR_ID_PATTERN.test(r.sensorId) &&
    isMeasurementType(r.measurementType) &&
    typeof r.value === 'number' &&
    Number.isFinite(r.value) &&
    typeof r.timestamp === 'string' &&
    !Number.isNaN(Date.parse(r.timestamp))
  );
}
