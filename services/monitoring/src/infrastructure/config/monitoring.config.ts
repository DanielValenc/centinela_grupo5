type Env = NodeJS.ProcessEnv;

export const MONITORING_CONFIG = Symbol("MonitoringConfig");

export interface PostgresConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  schema: string;
}

export interface MqttConfig {
  url: string;
  username: string;
  password: string;
}

export interface RabbitMqConfig {
  url: string;
}

export interface MonitoringConfig {
  postgres: PostgresConfig;
  mqtt: MqttConfig;
  rabbitmq: RabbitMqConfig;
  overflowHeightMeters: number;
}

const DEFAULT_OVERFLOW_HEIGHT_METERS = 2;

export function loadMonitoringConfig(env: Env = process.env): MonitoringConfig {
  return {
    postgres: {
      host: requireString(env, "POSTGRES_HOST"),
      port: requireNumber(env, "POSTGRES_PORT"),
      database: requireString(env, "POSTGRES_DB"),
      user: requireString(env, "POSTGRES_USER"),
      password: requireString(env, "POSTGRES_PASSWORD"),
      schema: requireString(env, "POSTGRES_SCHEMA"),
    },
    mqtt: loadMqttConfig(env),
    rabbitmq: { url: requireString(env, "RABBITMQ_URL") },
    overflowHeightMeters: optionalNumber(
      env,
      "OVERFLOW_HEIGHT_METERS",
      DEFAULT_OVERFLOW_HEIGHT_METERS,
    ),
  };
}

export function loadMqttConfig(env: Env = process.env): MqttConfig {
  return {
    // Credentials stay out of the URL so they cannot leak when it is logged.
    url: `mqtt://${requireString(env, "MQTT_HOST")}:${requireNumber(env, "MQTT_PORT")}`,
    username: requireString(env, "MQTT_USERNAME"),
    password: requireString(env, "MQTT_PASSWORD"),
  };
}

function requireString(env: Env, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

function requireNumber(env: Env, name: string): number {
  const value = Number(requireString(env, name));
  if (!Number.isFinite(value))
    throw new Error(`Environment variable ${name} must be a number`);
  return value;
}

function optionalNumber(env: Env, name: string, defaultValue: number): number {
  const raw = env[name]?.trim();
  if (!raw) return defaultValue;
  const value = Number(raw);
  if (!Number.isFinite(value))
    throw new Error(`Environment variable ${name} must be a number`);
  return value;
}
