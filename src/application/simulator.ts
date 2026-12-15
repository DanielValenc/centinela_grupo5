import {
  MeasurementType,
  Reading,
  SENSOR_ID_PATTERN,
  isMeasurementType,
  readingTopic,
} from '../domain/reading';
import { Random } from '../domain/rng';
import { anomalousValue, normalValue } from '../domain/signal-profiles';

/** Puerto de salida: por dónde salen las lecturas (MQTT, consola, pruebas...). */
export interface ReadingPublisher {
  publish(topic: string, payload: string): Promise<void>;
  close(): Promise<void>;
}

export type Mode = 'normal' | 'anomalous' | 'mixed';
export const MODES: readonly Mode[] = ['normal', 'anomalous', 'mixed'];

export interface SensorConfig {
  sensorId: string;
  measurementType: MeasurementType;
}

export interface SimulatorOptions {
  sensors: SensorConfig[];
  /** normal: solo lecturas normales; anomalous: solo anómalas; mixed: según anomalyRate. */
  mode: Mode;
  /** Probabilidad (0 a 1) de que una lectura sea anómala en modo mixed. */
  anomalyRate: number;
  /** Milisegundos entre rondas de lecturas. */
  intervalMs: number;
}

export interface SimulatorDependencies {
  publisher: ReadingPublisher;
  random: Random;
  now?: () => Date;
  log?: (message: string) => void;
  /** Pausa entre rondas; se inyecta en las pruebas. */
  sleep?: (ms: number) => Promise<void>;
}

export function validateOptions(options: SimulatorOptions): void {
  if (options.sensors.length === 0) throw new Error('Debe haber al menos un sensor');
  const seen = new Set<string>();
  for (const s of options.sensors) {
    if (!SENSOR_ID_PATTERN.test(s.sensorId)) throw new Error(`Identificador de sensor inválido: "${s.sensorId}"`);
    if (!isMeasurementType(s.measurementType)) throw new Error(`Tipo de medición inválido: "${s.measurementType}"`);
    if (seen.has(s.sensorId)) throw new Error(`Identificador de sensor repetido: "${s.sensorId}"`);
    seen.add(s.sensorId);
  }
  if (!MODES.includes(options.mode)) throw new Error(`Modo inválido: "${options.mode}"`);
  if (!(options.intervalMs > 0)) throw new Error('El intervalo debe ser mayor que 0');
  if (!(options.anomalyRate >= 0 && options.anomalyRate <= 1)) throw new Error('La tasa de anomalías debe estar entre 0 y 1');
}

export class SensorSimulator {
  private stopped = false;
  private timer?: NodeJS.Timeout;
  private wake?: () => void;

  constructor(
    private readonly options: SimulatorOptions,
    private readonly deps: SimulatorDependencies,
  ) {
    validateOptions(options);
  }

  generateReading(sensor: SensorConfig, anomalous: boolean): Reading {
    const value = anomalous
      ? anomalousValue(sensor.measurementType, this.deps.random)
      : normalValue(sensor.measurementType, this.deps.random);
    return {
      sensorId: sensor.sensorId,
      measurementType: sensor.measurementType,
      value,
      timestamp: (this.deps.now ?? (() => new Date()))().toISOString(),
    };
  }

  /** Una ronda: una lectura por sensor. Devuelve las que se publicaron bien. */
  async tick(): Promise<Reading[]> {
    const readings = this.options.sensors.map((s) => this.generateReading(s, this.shouldBeAnomalous()));
    const results = await Promise.allSettled(
      readings.map((r) => this.deps.publisher.publish(readingTopic(r.sensorId), JSON.stringify(r))),
    );
    const published: Reading[] = [];
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        published.push(readings[i]);
      } else {
        const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
        this.deps.log?.(`No se pudo publicar la lectura de ${readings[i].sensorId}: ${reason}`);
      }
    });
    return published;
  }

  /** Publica rondas hasta llegar a maxTicks o hasta que se llame a stop(). Devuelve las rondas hechas. */
  async run(maxTicks = Number.POSITIVE_INFINITY): Promise<number> {
    this.stopped = false;
    let ticks = 0;
    while (!this.stopped && ticks < maxTicks) {
      await this.tick();
      ticks++;
      if (this.stopped || ticks >= maxTicks) break;
      await this.pause(this.options.intervalMs);
    }
    return ticks;
  }

  stop(): void {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.wake?.();
    this.wake = undefined;
  }

  private shouldBeAnomalous(): boolean {
    if (this.options.mode === 'anomalous') return true;
    if (this.options.mode === 'normal') return false;
    return this.deps.random() < this.options.anomalyRate;
  }

  private pause(ms: number): Promise<void> {
    if (this.deps.sleep) return this.deps.sleep(ms);
    return new Promise<void>((resolve) => {
      this.wake = resolve;
      this.timer = setTimeout(() => {
        this.wake = undefined;
        resolve();
      }, ms);
    });
  }
}
