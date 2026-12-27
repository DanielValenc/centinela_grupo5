import type { Pool } from 'pg';
import { PostgresRainfallRepository } from './postgres-rainfall.repository';
import { PostgresEarthquakeRepository } from './postgres-earthquake.repository';

test.each([
  ['rainfall', PostgresRainfallRepository],
  ['earthquake', PostgresEarthquakeRepository],
])('%s se guarda y se lee en el esquema external_data', async (table, Repository) => {
  const query = jest.fn().mockResolvedValue({ rows: [{ payload: { value: 1 } }] });
  const repo = new Repository({ query } as unknown as Pool);
  await repo.initialize();
  await repo.save([]);
  await expect(repo.latest()).resolves.toEqual({ value: 1 });
  for (const [sql] of query.mock.calls) expect(sql).toContain('external_data.' + table);
});
