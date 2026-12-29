import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { connect } from 'amqplib';
import { CONFIRM_TIMEOUT_MS, RabbitMqEventPublisher, RETRY_DELAY_MS } from './rabbitmq-event-publisher';

jest.mock('amqplib', () => ({ connect: jest.fn() }));

const connectMock = connect as jest.Mock;
const URL = 'amqp://user:s3cret-value@rabbitmq:5672';
const EVENT = { eventId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301', type: 'water_level', value: 40 };

function fakeBroker() {
  const channel = Object.assign(new EventEmitter(), {
    assertExchange: jest.fn().mockResolvedValue({}),
    assertQueue: jest.fn().mockResolvedValue({}),
    bindQueue: jest.fn().mockResolvedValue({}),
    publish: jest.fn((_e, _k, _c, _o, confirm: (error: Error | null) => void) => confirm(null)),
  });
  const connection = Object.assign(new EventEmitter(), {
    createConfirmChannel: jest.fn().mockResolvedValue(channel),
    close: jest.fn(async () => {
      connection.emit('close');
    }),
  });
  return { connection, channel };
}

const settle = () => jest.advanceTimersByTimeAsync(0);

describe('RabbitMqEventPublisher', () => {
  let logged: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    connectMock.mockReset();
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function started() {
    const broker = fakeBroker();
    connectMock.mockResolvedValue(broker.connection);
    const publisher = new RabbitMqEventPublisher({ url: URL });
    publisher.onModuleInit();
    await settle();
    return { ...broker, publisher };
  }

  it('declares a durable fanout exchange with one durable queue per consumer', async () => {
    const { channel } = await started();

    expect(channel.assertExchange).toHaveBeenCalledWith('LecturaRegistrada', 'fanout', { durable: true });
    for (const queue of ['alerts.LecturaRegistrada', 'ai.LecturaRegistrada']) {
      expect(channel.assertQueue).toHaveBeenCalledWith(queue, { durable: true });
      expect(channel.bindQueue).toHaveBeenCalledWith(queue, 'LecturaRegistrada', '');
    }
  });

  it('sends a persistent message identified by the eventId', async () => {
    const { publisher, channel } = await started();

    await publisher.publish('LecturaRegistrada', EVENT);

    const [exchange, routingKey, content, options] = channel.publish.mock.calls[0];
    expect([exchange, routingKey]).toEqual(['LecturaRegistrada', '']);
    expect(JSON.parse((content as Buffer).toString())).toEqual(EVENT);
    expect(options).toEqual({ persistent: true, contentType: 'application/json', messageId: EVENT.eventId });
  });

  it('fails when the broker rejects the event', async () => {
    const { publisher, channel } = await started();
    channel.publish.mockImplementation((_e, _k, _c, _o, confirm) => confirm(new Error('nack')));

    await expect(publisher.publish('LecturaRegistrada', EVENT)).rejects.toThrow('rejected');
  });

  it('fails when the broker never confirms', async () => {
    const { publisher, channel } = await started();
    channel.publish.mockImplementation(() => undefined as never);

    const result = expect(publisher.publish('LecturaRegistrada', EVENT)).rejects.toThrow('did not confirm');
    await jest.advanceTimersByTimeAsync(CONFIRM_TIMEOUT_MS);
    await result;
  });

  it('keeps retrying until the broker answers, without logging the password', async () => {
    const broker = fakeBroker();
    connectMock.mockRejectedValueOnce(new Error('ECONNREFUSED')).mockResolvedValue(broker.connection);
    const publisher = new RabbitMqEventPublisher({ url: URL });

    publisher.onModuleInit();
    await settle();
    await expect(publisher.publish('LecturaRegistrada', EVENT)).rejects.toThrow('not connected');

    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    await expect(publisher.publish('LecturaRegistrada', EVENT)).resolves.toBeUndefined();
    expect(JSON.stringify(logged.mock.calls)).not.toContain('s3cret-value');
  });

  it.each(['connection', 'channel'] as const)('reconnects on its own when the %s closes', async (part) => {
    const broker = await started();

    broker[part].emit('close');
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS);

    expect(connectMock).toHaveBeenCalledTimes(2);
  });

  it('does not reconnect after the service shuts down', async () => {
    const { publisher, connection } = await started();

    await publisher.onModuleDestroy();
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS * 2);

    expect(connection.close).toHaveBeenCalled();
    expect(connectMock).toHaveBeenCalledTimes(1);
  });
});
