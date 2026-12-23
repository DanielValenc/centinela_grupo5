import { IngestReadingUseCase } from '../../application/use-cases/ingest-reading.use-case';
import { MqttReadingSubscriber } from '../../infrastructure/mqtt/mqtt-reading.subscriber';
import { ReadingConsumer, READINGS_TOPIC_FILTER, readingsTopic } from './reading.consumer';

const TIMESTAMP = '2026-12-22T10:00:00.000Z';

describe('ReadingConsumer', () => {
  const execute = jest.fn();
  const subscribe = jest.fn();
  const consumer = new ReadingConsumer(
    { subscribe } as unknown as MqttReadingSubscriber,
    { execute } as unknown as IngestReadingUseCase,
  );
  const payload = Buffer.from(
    JSON.stringify({ sensorId: 's1', type: 'inclination', value: 0.1, timestamp: TIMESTAMP }),
  );

  beforeEach(() => jest.clearAllMocks());

  it('uses the centinela topics', () => {
    expect(READINGS_TOPIC_FILTER).toBe('centinela/points/+/readings');
    expect(readingsTopic('point-1')).toBe('centinela/points/point-1/readings');
  });

  it('subscribes to the readings of every point', () => {
    consumer.onApplicationBootstrap();

    expect(subscribe).toHaveBeenCalledWith('centinela/points/+/readings', expect.any(Function));
  });

  it('takes the point from the topic', async () => {
    await consumer.handle('centinela/points/point-1/readings', payload);

    expect(execute).toHaveBeenCalledWith({
      pointId: 'point-1',
      sensorId: 's1',
      type: 'inclination',
      value: 0.1,
      timestamp: new Date(TIMESTAMP),
    });
  });
});
