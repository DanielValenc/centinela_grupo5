import { connect } from 'amqplib';
import { RabbitMqEventPublisher } from './rabbitmq-event-publisher';
import type { ClimaYSismos } from '../../domain/events/clima-y-sismos.event';

jest.mock('amqplib', () => ({ connect: jest.fn() }));

const channel = { on: jest.fn(), assertQueue: jest.fn(), sendToQueue: jest.fn(), waitForConfirms: jest.fn() };
const connection = { on: jest.fn(), createConfirmChannel: async () => channel, close: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  (connect as jest.Mock).mockResolvedValue(connection);
});

test('publica en la cola ClimaYSismos y cierra la conexión', async () => {
  const publisher = new RabbitMqEventPublisher('amqp://localhost');
  await publisher.initialize();
  await publisher.publish({ eventId: 'e1', kind: 'rainfall' } as ClimaYSismos);
  const [queue, body, options] = channel.sendToQueue.mock.calls[0];
  expect(queue).toBe('ClimaYSismos');
  expect(JSON.parse(body.toString())).toMatchObject({ eventId: 'e1' });
  expect(options).toMatchObject({ persistent: true, messageId: 'e1' });
  expect(connection.close).toHaveBeenCalledTimes(2);
});

test('si RabbitMQ no confirma, informa el error y cierra la conexión', async () => {
  channel.waitForConfirms.mockRejectedValueOnce(new Error('sin confirmación'));
  await expect(new RabbitMqEventPublisher('amqp://localhost').initialize()).rejects.toThrow('sin confirmación');
  expect(connection.close).toHaveBeenCalled();
});
