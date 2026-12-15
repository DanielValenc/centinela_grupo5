import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEASUREMENT_TYPES } from '../src/domain/reading';
import { createRng } from '../src/domain/rng';
import { PROFILES, anomalousValue, isOutOfNormalRange, normalValue } from '../src/domain/signal-profiles';

test('la misma semilla produce la misma secuencia y otra semilla, una distinta', () => {
  const a = createRng(42);
  const b = createRng(42);
  const c = createRng(43);
  const seqA = Array.from({ length: 5 }, () => a());
  const seqB = Array.from({ length: 5 }, () => b());
  const seqC = Array.from({ length: 5 }, () => c());
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
  assert.ok(seqA.every((n) => n >= 0 && n < 1));
});

for (const type of MEASUREMENT_TYPES) {
  test(`${type}: 1000 lecturas normales quedan dentro del rango normal`, () => {
    const random = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const v = normalValue(type, random);
      assert.equal(isOutOfNormalRange(type, v), false, `valor ${v} fuera de rango`);
    }
  });

  test(`${type}: 1000 lecturas anómalas quedan fuera del rango normal`, () => {
    const random = createRng(7);
    const { mean, anomalyOffset } = PROFILES[type];
    for (let i = 0; i < 1000; i++) {
      const v = anomalousValue(type, random);
      assert.equal(isOutOfNormalRange(type, v), true, `valor ${v} parece normal`);
      assert.ok(v >= mean + anomalyOffset.min - 1e-4 && v <= mean + anomalyOffset.max + 1e-4);
    }
  });

  test(`${type}: las lecturas normales promedian cerca de la media del perfil`, () => {
    const random = createRng(11);
    const n = 2000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += normalValue(type, random);
    assert.ok(Math.abs(sum / n - PROFILES[type].mean) < PROFILES[type].stdDev / 2);
  });
}

test('los valores se redondean a 4 decimales', () => {
  const random = createRng(3);
  for (let i = 0; i < 100; i++) {
    const v = normalValue('inclinacion', random);
    assert.equal(v, Math.round(v * 1e4) / 1e4);
  }
});
