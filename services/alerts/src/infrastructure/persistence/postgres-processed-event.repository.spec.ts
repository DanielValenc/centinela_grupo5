import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { Pool } from 'pg';
import { CONNECTION_TIMEOUT_MS, PostgresProcessedEventRepository } from './postgres-processed-event.repository';

jest.mock('pg', () => ({ Pool: jest.fn() }));

const EVENT_ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const CONFIG = {
  host: 'postgres',
  port: 5432,
  database: 'centinela',
  user: 'db-user',
  password: 'db-password',
  schema: 'alerts',
};

describe('PostgresProcessedEventRepository', () => {
  let logged: jest.SpyInstance;

  beforeEach(() => {
    logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  /** failOn: first word of the statements that fail. */
  function setup({ inserted = 1, failOn = [] as string[] } = {}) {
    const steps: string[] = [];
    const client = Object.assign(new EventEmitter(), {
      query: jest.fn(async (sql: string, _params?: unknown[]) => {
        const statement = sql.split(' ')[0];
        steps.push(statement);
        if (failOn.includes(statement)) throw new Error(`${statement} failed`);
        return { rowCount: statement === 'INSERT' ? inserted : null };
      }),
      release: jest.fn(),
    });
    const pool = Object.assign(new EventEmitter(), {
      connect: jest.fn().mockResolvedValue(client),
      query: jest.fn().mockResolvedValue({}),
      end: jest.fn().mockResolvedValue(undefined),
    });
    jest.mocked(Pool).mockImplementation(() => pool as never);
    const work = jest.fn(async () => {
      steps.push('work');
    });
    return { client, pool, steps, work, repository: new PostgresProcessedEventRepository(CONFIG) };
  }

  it('uses its own schema and does not wait forever for a connection', () => {
    setup();

    expect(Pool).toHaveBeenLastCalledWith(
      expect.objectContaining({
        user: 'db-user',
        options: '-c search_path=alerts',
        connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
      }),
    );
  });

  it('creates the table when the service starts', async () => {
    const { pool, repository } = setup();

    await repository.onModuleInit();

    expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS processed_events'));
  });

  it('saves a new event and runs the work in the same transaction', async () => {
    const { client, steps, work, repository } = setup();

    await expect(repository.runOnce(EVENT_ID, work)).resolves.toBe(true);

    expect(steps).toEqual(['BEGIN', 'INSERT', 'work', 'COMMIT']);
    expect(client.query).toHaveBeenCalledWith(expect.stringContaining('ON CONFLICT (event_id) DO NOTHING'), [EVENT_ID]);
    expect(client.release).toHaveBeenCalledWith(false);
  });

  it('does not run the work of a repeated event', async () => {
    const { client, work, repository } = setup({ inserted: 0 });

    await expect(repository.runOnce(EVENT_ID, work)).resolves.toBe(false);

    expect(work).not.toHaveBeenCalled();
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it('undoes the event when the work fails', async () => {
    const { client, steps, work, repository } = setup();
    work.mockRejectedValue(new Error('work failed'));

    await expect(repository.runOnce(EVENT_ID, work)).rejects.toThrow('work failed');

    expect(steps).toEqual(['BEGIN', 'INSERT', 'ROLLBACK']);
    expect(client.release).toHaveBeenCalledWith(false);
  });

  it.each(['INSERT', 'COMMIT'])('throws when %s fails', async (statement) => {
    const { steps, work, repository } = setup({ failOn: [statement] });

    await expect(repository.runOnce(EVENT_ID, work)).rejects.toThrow(`${statement} failed`);

    expect(steps.at(-1)).toBe('ROLLBACK');
  });

  it('destroys the client when it cannot even roll back', async () => {
    const { client, work, repository } = setup({ failOn: ['INSERT', 'ROLLBACK'] });

    await expect(repository.runOnce(EVENT_ID, work)).rejects.toThrow('INSERT failed');

    expect(client.release).toHaveBeenCalledWith(true);
  });

  it('throws when there is no connection', async () => {
    const { pool, work, repository } = setup();
    pool.connect.mockRejectedValue(new Error('ECONNREFUSED'));

    await expect(repository.runOnce(EVENT_ID, work)).rejects.toThrow('ECONNREFUSED');

    expect(work).not.toHaveBeenCalled();
  });

  // An EventEmitter without an 'error' listener throws: that is what would stop the process.
  it('survives a connection lost while idle or during the work', async () => {
    const { client, pool, work, repository } = setup();
    work.mockImplementation(async () => {
      client.emit('error', new Error('lost in use'));
    });

    expect(() => pool.emit('error', new Error('lost while idle'))).not.toThrow();
    await repository.runOnce(EVENT_ID, work);

    expect(logged).toHaveBeenCalledTimes(2);
    expect(client.listenerCount('error')).toBe(0);
  });

  it('closes the pool on application shutdown, not on module destroy', async () => {
    const { pool, repository } = setup();

    expect(repository).not.toHaveProperty('onModuleDestroy');
    await repository.onApplicationShutdown();

    expect(pool.end).toHaveBeenCalledTimes(1);
  });
});
