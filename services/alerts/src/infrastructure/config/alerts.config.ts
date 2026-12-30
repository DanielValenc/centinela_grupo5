type Env = NodeJS.ProcessEnv;

export const ALERTS_CONFIG = Symbol('AlertsConfig');

export interface PostgresConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  schema: string;
}

export interface RabbitMqConfig {
  url: string;
}

export interface AlertsConfig {
  postgres: PostgresConfig;
  rabbitmq: RabbitMqConfig;
}

export function loadAlertsConfig(env: Env = process.env): AlertsConfig {
  return {
    postgres: {
      host: requireString(env, 'POSTGRES_HOST'),
      port: requireNumber(env, 'POSTGRES_PORT'),
      database: requireString(env, 'POSTGRES_DB'),
      user: requireString(env, 'POSTGRES_USER'),
      password: requireString(env, 'POSTGRES_PASSWORD'),
      schema: requireString(env, 'POSTGRES_SCHEMA'),
    },
    rabbitmq: { url: requireString(env, 'RABBITMQ_URL') },
  };
}

function requireString(env: Env, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

function requireNumber(env: Env, name: string): number {
  const value = Number(requireString(env, name));
  if (!Number.isFinite(value)) throw new Error(`Environment variable ${name} must be a number`);
  return value;
}
