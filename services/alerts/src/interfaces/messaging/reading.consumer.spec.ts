import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import { UpdateRiskLevelUseCase } from '../../application/use-cases/update-risk-level.use-case';
import { MEASUREMENT_TYPES, MEASUREMENT_UNITS } from '../../domain/value-objects/measurement-type';
import { RabbitMqReadingSubscriber } from '../../infrastructure/messaging/rabbitmq-reading.subscriber';
import { ReadingConsumer } from './reading.consumer';

const EXAMPLE_FILE = join(__dirname, '../../../../../contracts/events/examples/lectura-registrada.json');
const EXAMPLE = JSON.parse(readFileSync(EXAMPLE_FILE, 'utf8'));

describe('ReadingConsumer', () => {
  let warned: jest.SpyInstance;

  beforeEach(() => {
    warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  /** Remembers the events in memory, with the same rules as the real repository. */
  function setup() {
    const saved = new Set<string>();
    const runOnce = jest.fn(async (eventId: string, work: () => Promise<void>) => {
      if (saved.has(eventId)) return false;
      await work();
      saved.add(eventId);
      return true;
    });
    const execute = jest.fn().mockResolvedValue(undefined);
    const subscribe = jest.fn();
    const consumer = new ReadingConsumer(
      { subscribe } as unknown as RabbitMqReadingSubscriber,
      { runOnce },
      { execute } as unknown as UpdateRiskLevelUseCase,
    );
    const send = (message: unknown) => consumer.handle(Buffer.from(JSON.stringify(message)), 'message-1');
    return { consumer, execute, runOnce, saved, send, subscribe };
  }

  it('handles the messages of the subscriber', async () => {
    const { consumer, execute, subscribe } = setup();

    consumer.onApplicationBootstrap();
    const [handler] = subscribe.mock.calls[0];
    await handler(readFileSync(EXAMPLE_FILE), 'message-1');

    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('passes the example of the contract to the use case', async () => {
    const { consumer, execute, runOnce } = setup();

    await consumer.handle(readFileSync(EXAMPLE_FILE), EXAMPLE.eventId);

    expect(runOnce).toHaveBeenCalledWith(EXAMPLE.eventId, expect.any(Function));
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute).toHaveBeenCalledWith({ ...EXAMPLE, timestamp: new Date(EXAMPLE.timestamp) });
    expect(warned).not.toHaveBeenCalled();
  });

  it.each(MEASUREMENT_TYPES)('accepts %s with its unit', async (type) => {
    const { execute, send } = setup();

    await send({ ...EXAMPLE, type, unit: MEASUREMENT_UNITS[type], deviation: -0.5 });

    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ type, deviation: -0.5 }));
  });

  it('ignores the fields it does not know', async () => {
    const { execute, send } = setup();

    await send({ ...EXAMPLE, extra: 'x' });

    expect(execute).toHaveBeenCalledWith(expect.not.objectContaining({ extra: 'x' }));
  });

  it.each([
    ['eventId', undefined, 'eventId must be a UUID'],
    ['eventId', 'tg49-test', 'eventId must be a UUID'],
    ['pointId', undefined, 'pointId is required'],
    ['pointId', '  ', 'pointId is required'],
    ['sensorId', 7, 'sensorId is required'],
    ['type', 'vibration', 'unknown measurement type'],
    ['value', '40', 'value must be a finite number'],
    ['value', null, 'value must be a finite number'],
    ['unit', 'm', 'unit of water_level must be %'],
    ['unit', undefined, 'unit of water_level must be %'],
    ['deviation', undefined, 'deviation must be a finite number or null'],
    ['deviation', '1', 'deviation must be a finite number or null'],
    ['timestamp', undefined, 'timestamp must be a valid ISO date in UTC'],
    ['timestamp', 1766502000000, 'timestamp must be a valid ISO date in UTC'],
    ['timestamp', 'ayer', 'timestamp must be a valid ISO date in UTC'],
    ['timestamp', '2026-12-23T15:00:00', 'timestamp must be a valid ISO date in UTC'],
    ['timestamp', '2026-13-01T15:00:00Z', 'timestamp must be a valid ISO date in UTC'],
    ['timestamp', '2026-02-30T15:00:00Z', 'timestamp must be a valid ISO date in UTC'],
  ])('discards an event with %s = %p', async (field, value, reason) => {
    const { runOnce, send } = setup();

    await send({ ...EXAMPLE, [field]: value });

    expect(runOnce).not.toHaveBeenCalled();
    expect(warned).toHaveBeenCalledWith(`Event discarded: messageId=message-1 reason=${reason}`);
  });

  it.each([
    ['is not JSON', 'hola'],
    ['is empty', ''],
    ['is null', 'null'],
    ['is a list', '[]'],
    ['has an infinite value', JSON.stringify(EXAMPLE).replace('"value":40', '"value":1e999')],
    ['has an infinite deviation', JSON.stringify(EXAMPLE).replace('"deviation":null', '"deviation":1e999')],
  ])('discards a message that %s', async (_case, content) => {
    const { consumer, runOnce } = setup();

    await expect(consumer.handle(Buffer.from(content))).resolves.toBeUndefined();

    expect(runOnce).not.toHaveBeenCalled();
    expect(warned).toHaveBeenCalledWith(expect.stringContaining('messageId=none'));
  });

  it('processes a repeated event only once', async () => {
    const { execute, saved, send } = setup();

    await send(EXAMPLE);
    await send(EXAMPLE);

    expect(execute).toHaveBeenCalledTimes(1);
    expect(saved.size).toBe(1);
  });

  it('throws when PostgreSQL fails, so the message is not lost', async () => {
    const { execute, runOnce, send } = setup();
    runOnce.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    await expect(send(EXAMPLE)).rejects.toThrow('ECONNREFUSED');
    expect(warned).not.toHaveBeenCalled();

    await send(EXAMPLE);
    expect(execute).toHaveBeenCalledTimes(1);
  });
});
