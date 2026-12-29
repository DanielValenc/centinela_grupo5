import { loadMonitoringConfig, loadMqttConfig } from "./monitoring.config";

const MQTT_ENV = {
  MQTT_HOST: "mosquitto",
  MQTT_PORT: "1883",
  MQTT_USERNAME: "monitoring-user",
  MQTT_PASSWORD: "s3cret-value",
};

const POSTGRES_ENV = {
  POSTGRES_HOST: "postgres",
  POSTGRES_PORT: "5432",
  POSTGRES_DB: "centinela",
  POSTGRES_USER: "db-user",
  POSTGRES_PASSWORD: "db-password",
  POSTGRES_SCHEMA: "monitoring",
};

const RABBITMQ_URL = "amqp://user:password@rabbitmq:5672";

const FULL_ENV = {
  ...MQTT_ENV,
  ...POSTGRES_ENV,
  RABBITMQ_URL,
};

describe("loadMqttConfig", () => {
  it("reads the credentials and keeps them out of the url", () => {
    expect(loadMqttConfig(MQTT_ENV)).toEqual({
      url: "mqtt://mosquitto:1883",
      username: "monitoring-user",
      password: "s3cret-value",
    });
  });

  describe.each(["MQTT_USERNAME", "MQTT_PASSWORD"])("%s", (name) => {
    it.each([
      ["missing", undefined],
      ["empty", ""],
      ["blank", "   "],
    ])("fails when it is %s", (_case, value) => {
      const env = { ...MQTT_ENV, [name]: value };

      expect(() => loadMqttConfig(env)).toThrow(
        `Missing environment variable ${name}`,
      );
      // The service startup loads the whole configuration, so it fails too.
      expect(() => loadMonitoringConfig({ ...POSTGRES_ENV, ...env })).toThrow(
        `Missing environment variable ${name}`,
      );
    });
  });
});

describe("overflowHeightMeters", () => {
  it("defaults to 2 when OVERFLOW_HEIGHT_METERS is not set", () => {
    expect(loadMonitoringConfig(FULL_ENV).overflowHeightMeters).toBe(2);
  });

  it.each([
    ["empty", ""],
    ["blank", "   "],
  ])("defaults to 2 when OVERFLOW_HEIGHT_METERS is %s", (_case, value) => {
    expect(
      loadMonitoringConfig({ ...FULL_ENV, OVERFLOW_HEIGHT_METERS: value })
        .overflowHeightMeters,
    ).toBe(2);
  });

  it("reads OVERFLOW_HEIGHT_METERS when it is set", () => {
    expect(
      loadMonitoringConfig({ ...FULL_ENV, OVERFLOW_HEIGHT_METERS: "3.5" })
        .overflowHeightMeters,
    ).toBe(3.5);
  });

  it("fails when OVERFLOW_HEIGHT_METERS is not a number", () => {
    expect(() =>
      loadMonitoringConfig({ ...FULL_ENV, OVERFLOW_HEIGHT_METERS: "abc" }),
    ).toThrow("Environment variable OVERFLOW_HEIGHT_METERS must be a number");
  });
});

describe("loadMonitoringConfig", () => {
  it("reads the RabbitMQ url", () => {
    const url = "amqp://user:password@rabbitmq:5672";

    expect(
      loadMonitoringConfig({ ...FULL_ENV, RABBITMQ_URL: url }).rabbitmq,
    ).toEqual({ url });
  });

  it("fails without the RabbitMQ url", () => {
    const { RABBITMQ_URL: _removed, ...envWithoutRabbit } = FULL_ENV;

    expect(() => loadMonitoringConfig(envWithoutRabbit)).toThrow(
      "Missing environment variable RABBITMQ_URL",
    );
  });
});
