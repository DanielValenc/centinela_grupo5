import { Pool } from 'pg';
import { PostgresReadingRepository } from './postgres-reading.repository';

jest.mock('pg', () => ({ Pool: jest.fn() }));

describe('PostgresReadingRepository', () => {
  it('filters by the current measurement types before applying the limit', async () => {
    const row = {
      point_id: 'point-1',
      sensor_id: 's1',
      type: 'crack',
      value: 0.4,
      recorded_at: new Date('2026-12-23T10:00:00.000Z'),
    };
    const query = jest.fn().mockResolvedValue({ rows: [row] });
    jest.mocked(Pool).mockImplementation(() => ({ query }) as never);
    const repository = new PostgresReadingRepository({
      host: 'postgres',
      port: 5432,
      database: 'centinela',
      user: 'db-user',
      password: 'db-password',
      schema: 'monitoring',
    });

    const readings = await repository.findRecent('point-1', 7);

    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/WHERE point_id = \$1\s+AND type = ANY\(\$2\)\s+ORDER BY .+\s+LIMIT \$3/);
    expect(params).toEqual(['point-1', ['inclination', 'crack', 'soil_moisture', 'rain', 'water_level'], 7]);
    expect(readings).toEqual([
      { pointId: 'point-1', sensorId: 's1', type: 'crack', value: 0.4, timestamp: row.recorded_at },
    ]);
  });
});
