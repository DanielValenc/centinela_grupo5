import { loadMonitoringConfig, loadMqttConfig } from './monitoring.config';

const MQTT_ENV = {
  MQTT_HOST: 'mosquitto',
  MQTT_PORT: '1883',
  MQTT_USERNAME: 'monitoring-user',
  MQTT_PASSWORD: 's3cret-value',
};

const POSTGRES_ENV = {
  POSTGRES_HOST: 'postgres',
  POSTGRES_PORT: '5432',
  POSTGRES_DB: 'centinela',
  POSTGRES_USER: 'db-user',
  POSTGRES_PASSWORD: 'db-password',
  POSTGRES_SCHEMA: 'monitoring',
};

describe('loadMqttConfig', () => {
  it('reads the credentials and keeps them out of the url', () => {
    expect(loadMqttConfig(MQTT_ENV)).toEqual({
      url: 'mqtt://mosquitto:1883',
      username: 'monitoring-user',
      password: 's3cret-value',
    });
  });

  describe.each(['MQTT_USERNAME', 'MQTT_PASSWORD'])('%s', (name) => {
    it.each([
      ['missing', undefined],
      ['empty', ''],
      ['blank', '   '],
    ])('fails when it is %s', (_case, value) => {
      const env = { ...MQTT_ENV, [name]: value };

      expect(() => loadMqttConfig(env)).toThrow(`Missing environment variable ${name}`);
      // The service startup loads the whole configuration, so it fails too.
      expect(() => loadMonitoringConfig({ ...POSTGRES_ENV, ...env })).toThrow(
        `Missing environment variable ${name}`,
      );
    });
  });
});

describe('loadMonitoringConfig', () => {
  const env = { ...MQTT_ENV, ...POSTGRES_ENV };

  it('reads the RabbitMQ url', () => {
    const url = 'amqp://user:password@rabbitmq:5672';

    expect(loadMonitoringConfig({ ...env, RABBITMQ_URL: url }).rabbitmq).toEqual({ url });
  });

  it('fails without the RabbitMQ url', () => {
    expect(() => loadMonitoringConfig(env)).toThrow('Missing environment variable RABBITMQ_URL');
  });
});
