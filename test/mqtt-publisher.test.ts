import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { MqttClientLike, MqttReadingPublisher } from '../src/infrastructure/mqtt-publisher';

class FakeClient extends EventEmitter {
  published: { topic: string; message: string; opts: { qos: number } }[] = [];
  ended = false;
  failPublish = false;
  publish(topic: string, message: string, opts: { qos: 0 | 1 | 2 }, cb: (err?: Error | null) => void): void {
    this.published.push({ topic, message, opts });
    cb(this.failPublish ? new Error('sin conexión') : undefined);
  }
  end(_force: boolean, _opts: object, cb: () => void): void {
    this.ended = true;
    cb();
  }
}

function connectWith(client: FakeClient, autoConnect = true) {
  const calls: { url: string; options: Record<string, unknown> }[] = [];
  const fn = (url: string, options: Record<string, unknown>): MqttClientLike => {
    calls.push({ url, options });
    if (autoConnect) setImmediate(() => client.emit('connect'));
    return client as unknown as MqttClientLike;
  };
  return { fn, calls };
}

test('conecta al broker con la URL y las credenciales dadas, y reconexión automática', async () => {
  const client = new FakeClient();
  const { fn, calls } = connectWith(client);
  await MqttReadingPublisher.connect({ url: 'mqtt://localhost:1883', username: 'u', password: 'p' }, () => {}, fn);
  assert.equal(calls[0].url, 'mqtt://localhost:1883');
  assert.equal(calls[0].options.username, 'u');
  assert.equal(calls[0].options.password, 'p');
  assert.equal(calls[0].options.reconnectPeriod, 2000);
});

test('publica en el tópico indicado con QoS 1 por defecto', async () => {
  const client = new FakeClient();
  const publisher = await MqttReadingPublisher.connect({ url: 'mqtt://x' }, () => {}, connectWith(client).fn);
  await publisher.publish('testigo/sensores/S1/lecturas', '{"a":1}');
  assert.deepEqual(client.published, [{ topic: 'testigo/sensores/S1/lecturas', message: '{"a":1}', opts: { qos: 1 } }]);
});

test('si el cliente falla al publicar, la promesa se rechaza', async () => {
  const client = new FakeClient();
  const publisher = await MqttReadingPublisher.connect({ url: 'mqtt://x' }, () => {}, connectWith(client).fn);
  client.failPublish = true;
  await assert.rejects(publisher.publish('t', 'p'), /sin conexión/);
});

test('falla con un mensaje claro si el broker no responde a tiempo', async () => {
  const client = new FakeClient();
  await assert.rejects(
    MqttReadingPublisher.connect({ url: 'mqtt://sin-broker:1883', connectTimeoutMs: 30 }, () => {}, connectWith(client, false).fn),
    /No se pudo conectar al broker mqtt:\/\/sin-broker:1883/,
  );
  assert.equal(client.ended, true);
});

test('registra errores, desconexiones y reconexiones sin romperse', async () => {
  const client = new FakeClient();
  const logs: string[] = [];
  await MqttReadingPublisher.connect({ url: 'mqtt://x' }, (m) => logs.push(m), connectWith(client).fn);
  client.emit('offline');
  client.emit('reconnect');
  client.emit('error', new Error('ECONNREFUSED'));
  client.emit('connect');
  assert.ok(logs.some((l) => l.includes('sin conexión')));
  assert.ok(logs.some((l) => l.includes('reconectando')));
  assert.ok(logs.some((l) => l.includes('ECONNREFUSED')));
  assert.equal(logs.filter((l) => l.includes('conectado al broker')).length, 2);
});

test('close() cierra el cliente', async () => {
  const client = new FakeClient();
  const publisher = await MqttReadingPublisher.connect({ url: 'mqtt://x' }, () => {}, connectWith(client).fn);
  await publisher.close();
  assert.equal(client.ended, true);
});
