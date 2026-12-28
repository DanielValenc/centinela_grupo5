import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { connect } from 'mqtt';
import { MqttReadingSubscriber } from './mqtt-reading.subscriber';

jest.mock('mqtt', () => ({ connect: jest.fn() }));

const CONFIG = { url: 'mqtt://mosquitto:1883', username: 'monitoring-user', password: 's3cret-value' };

describe('MqttReadingSubscriber', () => {
  const client = Object.assign(new EventEmitter(), { subscribe: jest.fn() });
  const logged = (['log', 'warn', 'error', 'debug', 'verbose'] as const).map((level) =>
    jest.spyOn(Logger.prototype, level).mockImplementation(),
  );
  const output = () => JSON.stringify(logged.flatMap((spy) => spy.mock.calls));

  beforeEach(() => {
    jest.clearAllMocks();
    client.removeAllListeners();
    jest.mocked(connect).mockReturnValue(client as never);
    new MqttReadingSubscriber(CONFIG).subscribe('topic', jest.fn());
  });

  afterAll(() => jest.restoreAllMocks());

  it('connects with the configured credentials and keeps retrying if they are rejected', () => {
    expect(connect).toHaveBeenCalledWith(
      CONFIG.url,
      expect.objectContaining({
        username: 'monitoring-user',
        password: 's3cret-value',
        reconnectOnConnackError: true,
      }),
    );
  });

  it('subscribes once connected, without logging the password', () => {
    client.subscribe.mockImplementation((_topic, _options, callback) => callback(null));

    client.emit('connect');

    expect(client.subscribe).toHaveBeenCalledWith('topic', { qos: 1 }, expect.any(Function));
    expect(output()).toContain('Subscribed to topic');
    expect(output()).not.toContain(CONFIG.password);
  });

  it('logs a rejected connection without the password', () => {
    client.emit('error', new Error('Connection refused: Not authorized'));

    expect(output()).toContain('Connection refused: Not authorized');
    expect(output()).not.toContain(CONFIG.password);
  });
});
