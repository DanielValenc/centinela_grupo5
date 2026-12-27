import type { Pool } from 'pg';
import type { Earthquake } from '../../domain/entities/earthquake';
import type { EarthquakeRepositoryPort } from '../../application/ports/earthquake.repository.port';

export class PostgresEarthquakeRepository implements EarthquakeRepositoryPort {
  constructor(private db: Pool) {}

  async initialize() {
    await this.db.query(`CREATE TABLE IF NOT EXISTS external_data.earthquake (
      id text PRIMARY KEY,
      observed_at timestamptz NOT NULL, value double precision NOT NULL,
      payload jsonb NOT NULL
    )`);
  }

  async save(items: Earthquake[]) {
    await this.db.query(`INSERT INTO external_data.earthquake
      (id, observed_at, value, payload)
      SELECT x->>'id',
             (x->>'timestamp')::timestamptz, (x->>'value')::float8, x
      FROM jsonb_array_elements($1::jsonb) AS x
      ON CONFLICT (id) DO UPDATE SET
      value = excluded.value, observed_at = excluded.observed_at, payload = excluded.payload`,
      [JSON.stringify(items)]);
  }

  async latest(): Promise<Earthquake | undefined> {
    const result = await this.db.query<{ payload: Earthquake }>(
      `SELECT payload FROM external_data.earthquake
       ORDER BY observed_at DESC LIMIT 1`);
    return result.rows[0]?.payload;
  }
}
