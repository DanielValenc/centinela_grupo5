import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { connect } from 'amqplib';
import { RabbitMqReadingSubscriber, RETRY_DELAY_MS } from './rabbitmq-reading.subscriber';

jest.mock('amqplib', () => ({ connect: jest.fn() }));

const connectMock = connect as jest.Mock;
const URL = 'amqp://user:s3cret-value@rabbitmq:5672';
const QUEUE = 'alerts.LecturaRegistrada';
const MESSAGE = { content: Buffer.from('{}'), properties: { messageId: 'message-1' } };

type Deliver = (message: typeof MESSAGE | null) => void;

function fakeBroker() {
  const steps: string[] = [];
  const step = (name: string) => jest.fn(() => void steps.push(name));
  const channel = Object.assign(new EventEmitter(), {
    assertExchange: jest.fn().mockResolvedValue({}),
    assertQueue: jest.fn().mockResolvedValue({}),
    bindQueue: jest.fn().mockResolvedValue({}),
    prefetch: jest.fn().mockResolvedValue({}),
    consume: jest.fn(async (_queue: string, _deliver: Deliver, _options: unknown) => ({ consumerTag: 'tag-1' })),
    cancel: jest.fn(async () => void steps.push('cancel')),
    ack: step('ack'),
    nack: step('nack'),
    close: jest.fn(async () => void channel.emit('close')),
  });
  const connection = Object.assign(new EventEmitter(), {
    createChannel: jest.fn().mockResolvedValue(channel),
    close: jest.fn(async () => {
      steps.push('close');
      connection.emit('close');
    }),
  });
  const deliver: Deliver = (message) => channel.consume.mock.calls[0][1](message);
  return { connection, channel, steps, deliver };
}

/** A handler that waits until the test finishes it. */
function slowHandler() {
  let finish!: () => void;
  const handler = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  return { handler, finish: () => finish() };
}

const settle = () => jest.advanceTimersByTimeAsync(0);

describe('RabbitMqReadingSubscriber', () => {
  let logged: jest.SpyInstance[];
  const output = () => JSON.stringify(logged.flatMap((spy) => spy.mock.calls));

  beforeEach(() => {
    jest.useFakeTimers();
    connectMock.mockReset();
    logged = (['log', 'warn', 'error'] as const).map((level) =>
      jest.spyOn(Logger.prototype, level).mockImplementation(() => undefined),
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function started(handler: jest.Mock = jest.fn().mockResolvedValue(undefined)) {
    const broker = fakeBroker();
    connectMock.mockResolvedValueOnce(broker.connection);
    const subscriber = new RabbitMqReadingSubscriber({ url: URL });
    subscriber.subscribe(handler);
    await settle();
    return { ...broker, handler, subscriber };
  }

  it('declares the queue like Monitoring and takes one message at a time', async () => {
    const { channel } = await started();

    expect(channel.assertExchange.mock.calls).toEqual([['LecturaRegistrada', 'fanout', { durable: true }]]);
    expect(channel.assertQueue.mock.calls).toEqual([[QUEUE, { durable: true }]]);
    expect(channel.bindQueue.mock.calls).toEqual([[QUEUE, 'LecturaRegistrada', '']]);
    expect(channel.prefetch).toHaveBeenCalledWith(1);
    expect(channel.consume).toHaveBeenCalledWith(QUEUE, expect.any(Function), { noAck: false });
    expect(channel.prefetch.mock.invocationCallOrder[0]).toBeLessThan(channel.consume.mock.invocationCallOrder[0]);
  });

  it('confirms the message only when the handler finishes', async () => {
    const { handler, finish } = slowHandler();
    const { channel, deliver } = await started(handler);

    deliver(MESSAGE);
    await settle();
    expect(handler).toHaveBeenCalledWith(MESSAGE.content, 'message-1');
    expect(channel.ack).not.toHaveBeenCalled();

    finish();
    await settle();
    expect(channel.ack).toHaveBeenCalledWith(MESSAGE);
    expect(channel.nack).not.toHaveBeenCalled();
  });

  it('waits before returning a failed message to the queue', async () => {
    const { channel, deliver } = await started(jest.fn().mockRejectedValue(new Error('ECONNREFUSED')));

    deliver(MESSAGE);
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS - 1);
    expect(output()).toContain('ECONNREFUSED');
    expect(channel.nack).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(1);
    expect(channel.nack).toHaveBeenCalledWith(MESSAGE, false, true);
    expect(channel.ack).not.toHaveBeenCalled();
  });

  it('starts without RabbitMQ and keeps retrying, without logging the password', async () => {
    const broker = fakeBroker();
    connectMock
      .mockRejectedValueOnce(new Error('connect ECONNREFUSED'))
      .mockRejectedValueOnce(new Error('connect ECONNREFUSED'))
      .mockResolvedValueOnce(broker.connection);

    expect(() => new RabbitMqReadingSubscriber({ url: URL }).subscribe(jest.fn())).not.toThrow();
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS * 2);

    expect(connectMock).toHaveBeenCalledTimes(3);
    expect(broker.channel.consume).toHaveBeenCalledTimes(1);
    expect(output()).toContain('ECONNREFUSED');
    expect(output()).not.toContain('s3cret-value');
  });

  it('retries when RabbitMQ rejects the queue', async () => {
    const broker = fakeBroker();
    broker.channel.assertQueue.mockRejectedValue(new Error('PRECONDITION_FAILED'));
    connectMock.mockResolvedValueOnce(broker.connection).mockResolvedValueOnce(fakeBroker().connection);

    new RabbitMqReadingSubscriber({ url: URL }).subscribe(jest.fn());
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS);

    expect(broker.connection.close).toHaveBeenCalled();
    expect(connectMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['the connection closes', (broker: ReturnType<typeof fakeBroker>) => broker.connection.emit('close')],
    ['the channel closes', (broker: ReturnType<typeof fakeBroker>) => broker.channel.emit('close')],
    ['RabbitMQ cancels the consumer', (broker: ReturnType<typeof fakeBroker>) => broker.deliver(null)],
  ])('reconnects and listens again when %s', async (_case, fail) => {
    const broker = await started();
    const next = fakeBroker();
    connectMock.mockResolvedValueOnce(next.connection);

    fail(broker);
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    next.deliver(MESSAGE);
    await settle();

    expect(connectMock).toHaveBeenCalledTimes(2);
    expect(broker.handler).toHaveBeenCalledTimes(1);
    expect(next.channel.ack).toHaveBeenCalledWith(MESSAGE);
  });

  it('survives an error of the connection or the channel', async () => {
    const { connection, channel } = await started();

    expect(() => connection.emit('error', new Error('ECONNRESET'))).not.toThrow();
    expect(() => channel.emit('error', new Error('channel failed'))).not.toThrow();
  });

  it.each([
    ['ack', jest.fn().mockResolvedValue(undefined)],
    ['nack', jest.fn().mockRejectedValue(new Error('failed'))],
  ] as const)('survives an %s on a closed channel and keeps working', async (method, handler) => {
    const { channel, deliver } = await started(handler);
    channel[method].mockImplementationOnce(() => {
      throw new Error('Channel closed');
    });

    deliver(MESSAGE);
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    expect(output()).toContain('it will be delivered again: Channel closed');

    deliver(MESSAGE);
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    expect(channel[method]).toHaveBeenCalledTimes(2);
  });

  it('does not process the same message twice at once after a reconnection', async () => {
    const { handler, finish } = slowHandler();
    const { connection, deliver } = await started(handler);
    const next = fakeBroker();
    connectMock.mockResolvedValueOnce(next.connection);

    deliver(MESSAGE);
    await settle();
    connection.emit('close');
    await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    next.deliver(MESSAGE);
    await settle();
    expect(handler).toHaveBeenCalledTimes(1);

    finish();
    await settle();
    expect(handler).toHaveBeenCalledTimes(2);
  });

  describe('onModuleDestroy', () => {
    it('waits for the message in progress and confirms it before closing', async () => {
      const { handler, finish } = slowHandler();
      const { subscriber, steps, deliver } = await started(handler);
      deliver(MESSAGE);
      await settle();

      const closed = subscriber.onModuleDestroy();
      await settle();
      expect(steps).toEqual(['cancel']);

      finish();
      await closed;
      expect(steps).toEqual(['cancel', 'ack', 'close']);
    });

    it('ends the pause and returns the message to the queue', async () => {
      const { subscriber, channel, steps, deliver } = await started(jest.fn().mockRejectedValue(new Error('failed')));
      deliver(MESSAGE);
      await settle();

      // The clock does not move: with the pause still active this would never finish.
      await subscriber.onModuleDestroy();

      expect(channel.nack).toHaveBeenCalledWith(MESSAGE, false, true);
      expect(steps.at(-1)).toBe('close');
      expect(jest.getTimerCount()).toBe(0);
    });

    it('does not start a pause when the message fails during the shutdown', async () => {
      let fail!: (error: Error) => void;
      const { subscriber, steps, deliver } = await started(
        jest.fn(() => new Promise<void>((_resolve, reject) => (fail = reject))),
      );
      deliver(MESSAGE);
      await settle();

      const closed = subscriber.onModuleDestroy();
      fail(new Error('failed'));
      await closed;

      expect(steps).toEqual(['cancel', 'nack', 'close']);
      expect(jest.getTimerCount()).toBe(0);
    });

    it('does not process a message that arrives during the shutdown', async () => {
      const { subscriber, channel, handler, deliver } = await started();

      const closed = subscriber.onModuleDestroy();
      deliver(MESSAGE);
      await closed;

      expect(handler).not.toHaveBeenCalled();
      expect(channel.ack).not.toHaveBeenCalled();
    });

    it('stops the retries', async () => {
      connectMock.mockRejectedValue(new Error('ECONNREFUSED'));
      const subscriber = new RabbitMqReadingSubscriber({ url: URL });
      subscriber.subscribe(jest.fn());
      await settle();

      await subscriber.onModuleDestroy();
      await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS * 2);

      expect(connectMock).toHaveBeenCalledTimes(1);
    });

    it('closes a connection that opens after the shutdown', async () => {
      const broker = fakeBroker();
      let open!: (connection: unknown) => void;
      connectMock.mockReturnValueOnce(new Promise((resolve) => (open = resolve)));
      const subscriber = new RabbitMqReadingSubscriber({ url: URL });
      subscriber.subscribe(jest.fn());

      await subscriber.onModuleDestroy();
      open(broker.connection);
      await jest.advanceTimersByTimeAsync(RETRY_DELAY_MS * 2);

      expect(broker.connection.close).toHaveBeenCalled();
      expect(broker.channel.consume).not.toHaveBeenCalled();
      expect(connectMock).toHaveBeenCalledTimes(1);
    });
  });
});
