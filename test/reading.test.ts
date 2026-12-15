import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOPIC_FILTER, isValidReading, readingTopic } from '../src/domain/reading';

const valid = { sensorId: 'SIM-INC-001', measurementType: 'inclinacion', value: 0.31, timestamp: '2026-12-14T15:00:00.000Z' };

test('una lectura con los cuatro campos correctos es válida', () => {
  assert.equal(isValidReading(valid), true);
});

test('rechaza lecturas incompletas o con tipos incorrectos', () => {
  assert.equal(isValidReading(null), false);
  assert.equal(isValidReading('texto'), false);
  assert.equal(isValidReading({ ...valid, sensorId: undefined }), false);
  assert.equal(isValidReading({ ...valid, sensorId: 'con espacio' }), false);
  assert.equal(isValidReading({ ...valid, measurementType: 'temperatura' }), false);
  assert.equal(isValidReading({ ...valid, value: '0.31' }), false);
  assert.equal(isValidReading({ ...valid, value: Number.NaN }), false);
  assert.equal(isValidReading({ ...valid, timestamp: 'ayer' }), false);
});

test('el tópico lleva el identificador del sensor y coincide con el filtro de Monitoreo', () => {
  assert.equal(readingTopic('SIM-INC-001'), 'testigo/sensores/SIM-INC-001/lecturas');
  assert.equal(TOPIC_FILTER, 'testigo/sensores/+/lecturas');
});

test('no arma tópicos con identificadores peligrosos', () => {
  assert.throws(() => readingTopic('a/b'), /inválido/);
  assert.throws(() => readingTopic('a+b'), /inválido/);
  assert.throws(() => readingTopic('#'), /inválido/);
  assert.throws(() => readingTopic(''), /inválido/);
});
