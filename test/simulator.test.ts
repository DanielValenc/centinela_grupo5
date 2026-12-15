import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ReadingPublisher, SensorSimulator, SimulatorOptions } from '../src/application/simulator';
import { Reading, isValidReading, readingTopic } from '../src/domain/reading';
import { createRng } from '../src/domain/rng';
import { isOutOfNormalRange } from '../src/domain/signal-profiles';

class FakePublisher implements ReadingPublisher {
  messages: { topic: string; payload: string }[] = [];
  closed = false;
  failFor?: string;
  async publish(topic: string, payload: string): Promise<void> {
    if (this.failFor && topic.includes(this.failFor)) throw new Error('broker caído');
    this.messages.push({ topic, payload });
  }
  async close(): Promise<void> {
    this.closed = true;
  }
  readings(): Reading[] {
    return this.messages.map((m) => JSON.parse(m.payload) as Reading);
  }
}

const SENSORS: SimulatorOptions['sensors'] = [
  { sensorId: 'SIM-INC-001', measurementType: 'inclinacion' },
  { sensorId: 'SIM-VIB-001', measurementType: 'vibracion' },
  { sensorId: 'SIM-FIS-001', measurementType: 'fisura' },
];

function build(overrides: Partial<SimulatorOptions> = {}, extra: { publisher?: FakePublisher; sleep?: (ms: number) => Promise<void>; log?: (m: string) => void } = {}) {
  const publisher = extra.publisher ?? new FakePublisher();
  const options: SimulatorOptions = { sensors: SENSORS, mode: 'normal', anomalyRate: 0.1, intervalMs: 1000, ...overrides };
  const simulator = new SensorSimulator(options, {
    publisher,
    random: createRng(1),
    now: () => new Date('2026-12-14T15:00:00.000Z'),
    sleep: extra.sleep ?? (async () => {}),
    log: extra.log,
  });
  return { simulator, publisher };
}

test('cada ronda publica una lectura por sensor, en el tópico de cada sensor', async () => {
  const { simulator, publisher } = build();
  const published = await simulator.tick();
  assert.equal(published.length, 3);
  assert.deepEqual(
    publisher.messages.map((m) => m.topic),
    SENSORS.map((s) => readingTopic(s.sensorId)),
  );
});

test('el mensaje lleva exactamente identificador, tipo, valor y fecha, y es una lectura válida', async () => {
  const { simulator, publisher } = build();
  await simulator.tick();
  for (const reading of publisher.readings()) {
    assert.deepEqual(Object.keys(reading).sort(), ['measurementType', 'sensorId', 'timestamp', 'value']);
    assert.equal(isValidReading(reading), true);
    assert.equal(reading.timestamp, '2026-12-14T15:00:00.000Z');
  }
});

test('modo normal: ninguna lectura es anómala', async () => {
  const { simulator, publisher } = build({ mode: 'normal' });
  await simulator.run(200);
  const readings = publisher.readings();
  assert.equal(readings.length, 600);
  assert.ok(readings.every((r) => !isOutOfNormalRange(r.measurementType, r.value)));
});

test('modo anómalo: todas las lecturas son anómalas', async () => {
  const { simulator, publisher } = build({ mode: 'anomalous' });
  await simulator.run(200);
  assert.ok(publisher.readings().every((r) => isOutOfNormalRange(r.measurementType, r.value)));
});

test('modo mixto: la proporción de anomalías se acerca a la tasa pedida', async () => {
  const { simulator, publisher } = build({ mode: 'mixed', anomalyRate: 0.3 });
  await simulator.run(500);
  const readings = publisher.readings();
  const rate = readings.filter((r) => isOutOfNormalRange(r.measurementType, r.value)).length / readings.length;
  assert.ok(rate > 0.25 && rate < 0.35, `tasa observada ${rate}`);
});

test('modo mixto con tasa 0 y tasa 1 se comporta como normal y anómalo', async () => {
  const zero = build({ mode: 'mixed', anomalyRate: 0 });
  await zero.simulator.run(100);
  assert.ok(zero.publisher.readings().every((r) => !isOutOfNormalRange(r.measurementType, r.value)));
  const one = build({ mode: 'mixed', anomalyRate: 1 });
  await one.simulator.run(100);
  assert.ok(one.publisher.readings().every((r) => isOutOfNormalRange(r.measurementType, r.value)));
});

test('con la misma semilla se publican las mismas lecturas', async () => {
  const a = build({ mode: 'mixed' });
  const b = build({ mode: 'mixed' });
  await a.simulator.run(20);
  await b.simulator.run(20);
  assert.deepEqual(a.publisher.messages, b.publisher.messages);
});

test('si un sensor falla al publicar, los demás se publican y el fallo se registra', async () => {
  const publisher = new FakePublisher();
  publisher.failFor = 'SIM-VIB-001';
  const logs: string[] = [];
  const { simulator } = build({}, { publisher, log: (m) => logs.push(m) });
  const published = await simulator.tick();
  assert.deepEqual(published.map((r) => r.sensorId), ['SIM-INC-001', 'SIM-FIS-001']);
  assert.equal(logs.length, 1);
  assert.match(logs[0], /SIM-VIB-001.*broker caído/);
});

test('run(n) hace n rondas y no espera después de la última', async () => {
  const sleeps: number[] = [];
  const { simulator, publisher } = build({ intervalMs: 500 }, { sleep: async (ms) => void sleeps.push(ms) });
  const ticks = await simulator.run(3);
  assert.equal(ticks, 3);
  assert.equal(publisher.messages.length, 9);
  assert.deepEqual(sleeps, [500, 500]);
});

test('stop() durante la pausa termina el ciclo', async () => {
  let simulatorRef: SensorSimulator;
  const built = build({}, { sleep: async () => simulatorRef.stop() });
  simulatorRef = built.simulator;
  const ticks = await built.simulator.run();
  assert.equal(ticks, 1);
});

test('stop() interrumpe la pausa real sin esperar todo el intervalo', async () => {
  const publisher = new FakePublisher();
  const simulator = new SensorSimulator(
    { sensors: SENSORS, mode: 'normal', anomalyRate: 0, intervalMs: 60_000 },
    { publisher, random: createRng(1) },
  );
  const running = simulator.run();
  setTimeout(() => simulator.stop(), 20);
  const started = Date.now();
  const ticks = await running;
  assert.equal(ticks, 1);
  assert.ok(Date.now() - started < 2000);
});

test('rechaza configuraciones inválidas', () => {
  const make = (o: Partial<SimulatorOptions>) => () => build(o);
  assert.throws(make({ sensors: [] }), /al menos un sensor/);
  assert.throws(make({ sensors: [SENSORS[0], SENSORS[0]] }), /repetido/);
  assert.throws(make({ sensors: [{ sensorId: 'a/b', measurementType: 'fisura' }] }), /inválido/);
  assert.throws(make({ sensors: [{ sensorId: 'X1', measurementType: 'humedad' as never }] }), /Tipo de medición/);
  assert.throws(make({ mode: 'raro' as never }), /Modo inválido/);
  assert.throws(make({ intervalMs: 0 }), /intervalo/);
  assert.throws(make({ anomalyRate: 1.5 }), /entre 0 y 1/);
});
