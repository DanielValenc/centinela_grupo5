import { Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { ProcessedEventRepositoryPort } from '../../application/ports/processed-event.repository.port';
import { PostgresConfig } from '../config/alerts.config';

// Provisional until the service adopts migrations.
const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS processed_events (
    event_id     UUID PRIMARY KEY,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
`;

const INSERT_SQL = 'INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT (event_id) DO NOTHING';

export const CONNECTION_TIMEOUT_MS = 5000;

export class PostgresProcessedEventRepository
  implements ProcessedEventRepositoryPort, OnModuleInit, OnApplicationShutdown
{
  private readonly logger = new Logger(PostgresProcessedEventRepository.name);
  private readonly pool: Pool;
  // Without an 'error' listener a lost connection would stop the whole process.
  private readonly onConnectionError = (error: Error): void =>
    this.logger.error(`PostgreSQL connection lost: ${error.message}`);

  constructor(config: PostgresConfig) {
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      options: `-c search_path=${config.schema}`,
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    });
    this.pool.on('error', this.onConnectionError);
  }

  async onModuleInit(): Promise<void> {
    await this.pool.query(CREATE_TABLE_SQL);
  }

  /** Runs after every onModuleDestroy, where RabbitMQ closes: the message in progress can still finish. */
  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }

  async runOnce(eventId: string, work: () => Promise<void>): Promise<boolean> {
    const client = await this.pool.connect();
    // The pool only listens to idle clients.
    client.on('error', this.onConnectionError);
    let broken = false;
    try {
      await client.query('BEGIN');
      const { rowCount } = await client.query(INSERT_SQL, [eventId]);
      const isNew = rowCount === 1;
      if (isNew) await work();
      await client.query('COMMIT');
      return isNew;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {
        broken = true;
      });
      throw error;
    } finally {
      // A broken client is destroyed instead of going back to the pool.
      client.release(broken);
      client.off('error', this.onConnectionError);
    }
  }
}
