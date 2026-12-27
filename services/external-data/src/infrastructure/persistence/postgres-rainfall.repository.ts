import type { Pool } from 'pg';
import type { Rainfall } from '../../domain/entities/rainfall';
import type { RainfallRepositoryPort } from '../../application/ports/rainfall.repository.port';

export class PostgresRainfallRepository implements RainfallRepositoryPort {
  constructor(private db: Pool) {}

  async initialize() {
    await this.db.query(`CREATE TABLE IF NOT EXISTS external_data.rainfall (
      source text NOT NULL, latitude double precision NOT NULL, longitude double precision NOT NULL,
      observed_at timestamptz NOT NULL, value double precision NOT NULL,
      payload jsonb NOT NULL, PRIMARY KEY (source, latitude, longitude, observed_at)
    )`);
  }

  async save(items: Rainfall[]) {
    await this.db.query(`INSERT INTO external_data.rainfall
      (source, latitude, longitude, observed_at, value, payload)
      SELECT x->>'source', (x->>'latitude')::float8, (x->>'longitude')::float8,
             (x->>'timestamp')::timestamptz, (x->>'value')::float8, x
      FROM jsonb_array_elements($1::jsonb) AS x
      ON CONFLICT (source, latitude, longitude, observed_at) DO UPDATE SET
      value = excluded.value, observed_at = excluded.observed_at, payload = excluded.payload`,
      [JSON.stringify(items)]);
  }

  async latest(): Promise<Rainfall | undefined> {
    const result = await this.db.query<{ payload: Rainfall }>(
      `SELECT payload FROM external_data.rainfall WHERE source = 'open_meteo'
       ORDER BY observed_at DESC LIMIT 1`);
    return result.rows[0]?.payload;
  }
}
