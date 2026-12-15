import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { ReadingRepositoryPort } from '../../application/ports/reading.repository.port';
import { Reading } from '../../domain/value-objects/reading';
import { PostgresConfig } from '../config/monitoring.config';

interface ReadingRow {
  point_id: string;
  sensor_id: string;
  type: string;
  value: number;
  recorded_at: Date;
}

// Provisional until the service adopts migrations.
const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS readings (
    id          BIGSERIAL PRIMARY KEY,
    point_id    TEXT NOT NULL,
    sensor_id   TEXT NOT NULL,
    type        TEXT NOT NULL,
    value       DOUBLE PRECISION NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS readings_point_recorded_at_idx
    ON readings (point_id, recorded_at DESC);
`;

const COLUMNS = 'point_id, sensor_id, type, value, recorded_at';

export class PostgresReadingRepository implements ReadingRepositoryPort, OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;

  constructor(config: PostgresConfig) {
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      options: `-c search_path=${config.schema}`,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.pool.query(CREATE_TABLE_SQL);
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  async save(reading: Reading): Promise<void> {
    await this.pool.query(
      `INSERT INTO readings (${COLUMNS}) VALUES ($1, $2, $3, $4, $5)`,
      [reading.pointId, reading.sensorId, reading.type, reading.value, reading.timestamp],
    );
  }

  async findLatestPerSensor(pointId: string): Promise<Reading[]> {
    const { rows } = await this.pool.query<ReadingRow>(
      `SELECT DISTINCT ON (sensor_id) ${COLUMNS}
         FROM readings
        WHERE point_id = $1
        ORDER BY sensor_id, recorded_at DESC, id DESC`,
      [pointId],
    );
    return rows.map(toReading);
  }

  async findRecent(pointId: string, limit: number): Promise<Reading[]> {
    const { rows } = await this.pool.query<ReadingRow>(
      `SELECT ${COLUMNS}
         FROM readings
        WHERE point_id = $1
        ORDER BY recorded_at DESC, id DESC
        LIMIT $2`,
      [pointId, limit],
    );
    return rows.map(toReading);
  }
}

function toReading(row: ReadingRow): Reading {
  return Reading.create({
    pointId: row.point_id,
    sensorId: row.sensor_id,
    type: row.type,
    value: row.value,
    timestamp: row.recorded_at,
  });
}
