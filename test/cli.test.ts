import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadSensors, main, parseCli } from '../src/interfaces/cli';

test('valores por defecto', () => {
  const c = parseCli([], {});
  assert.equal(c.mode, 'mixed');
  assert.equal(c.intervalMs, 2000);
  assert.equal(c.anomalyRate, 0.1);
  assert.equal(c.count, Number.POSITIVE_INFINITY);
  assert.equal(c.url, 'mqtt://localhost:1883');
  assert.equal(c.dryRun, false);
});

test('opciones y variable MQTT_URL', () => {
  const c = parseCli(['-m', 'anomalous', '-i', '500', '--anomaly-rate', '0.4', '-n', '5', '--seed', '9', '--dry-run'], { MQTT_URL: 'mqtt://broker:1883' });
  assert.deepEqual(
    { mode: c.mode, intervalMs: c.intervalMs, anomalyRate: c.anomalyRate, count: c.count, seed: c.seed, dryRun: c.dryRun, url: c.url },
    { mode: 'anomalous', intervalMs: 500, anomalyRate: 0.4, count: 5, seed: 9, dryRun: true, url: 'mqtt://broker:1883' },
  );
  assert.equal(parseCli(['--url', 'mqtt://otro:1883'], { MQTT_URL: 'mqtt://broker:1883' }).url, 'mqtt://otro:1883');
});

test('rechaza modo y números inválidos', () => {
  assert.throws(() => parseCli(['--mode', 'raro']), /Modo inválido/);
  assert.throws(() => parseCli(['--interval', 'abc']), /no es un número/);
});

test('loadSensors lee la lista del archivo de configuración', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sim-'));
  const file = join(dir, 's.json');
  writeFileSync(file, JSON.stringify({ sensors: [{ sensorId: 'A1', measurementType: 'fisura' }] }));
  assert.deepEqual(loadSensors(file), [{ sensorId: 'A1', measurementType: 'fisura' }]);
  writeFileSync(file, '{}');
  assert.throws(() => loadSensors(file), /lista "sensors"/);
});

test('main con --dry-run imprime las lecturas y termina con código 0', async () => {
  const lines: string[] = [];
  const original = console.log;
  console.log = (line?: unknown) => void lines.push(String(line));
  const originalErr = console.error;
  console.error = () => {};
  try {
    const code = await main(['--dry-run', '-n', '2', '--seed', '1', '--sensors', 'config/sensores.json'], {});
    assert.equal(code, 0);
  } finally {
    console.log = original;
    console.error = originalErr;
  }
  assert.equal(lines.length, 6);
  assert.ok(lines.every((l) => l.startsWith('testigo/sensores/SIM-')));
});
