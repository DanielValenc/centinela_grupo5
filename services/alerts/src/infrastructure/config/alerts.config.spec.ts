import { loadAlertsConfig } from './alerts.config';

const ENV = {
  POSTGRES_HOST: 'postgres',
  POSTGRES_PORT: '5432',
  POSTGRES_DB: 'centinela',
  POSTGRES_USER: 'db-user',
  POSTGRES_PASSWORD: 'db-password',
  POSTGRES_SCHEMA: 'alerts',
  RABBITMQ_URL: 'amqp://user:password@rabbitmq:5672',
};

describe('loadAlertsConfig', () => {
  it('reads the PostgreSQL and RabbitMQ settings', () => {
    expect(loadAlertsConfig(ENV)).toEqual({
      postgres: {
        host: 'postgres',
        port: 5432,
        database: 'centinela',
        user: 'db-user',
        password: 'db-password',
        schema: 'alerts',
      },
      rabbitmq: { url: 'amqp://user:password@rabbitmq:5672' },
    });
  });

  describe.each(Object.keys(ENV))('%s', (name) => {
    it.each([
      ['missing', undefined],
      ['empty', ''],
      ['blank', '   '],
    ])('fails when it is %s', (_case, value) => {
      expect(() => loadAlertsConfig({ ...ENV, [name]: value })).toThrow(`Missing environment variable ${name}`);
    });
  });

  it('fails when the port is not a number', () => {
    expect(() => loadAlertsConfig({ ...ENV, POSTGRES_PORT: 'abc' })).toThrow(
      'Environment variable POSTGRES_PORT must be a number',
    );
  });
});
