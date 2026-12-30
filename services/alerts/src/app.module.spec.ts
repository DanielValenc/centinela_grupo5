import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { connect } from 'amqplib';
import { Pool } from 'pg';
import { AppModule } from './app.module';

jest.mock('pg', () => ({ Pool: jest.fn() }));
jest.mock('amqplib', () => ({ connect: jest.fn() }));

const ENV = {
  POSTGRES_HOST: 'postgres',
  POSTGRES_PORT: '5432',
  POSTGRES_DB: 'centinela',
  POSTGRES_USER: 'db-user',
  POSTGRES_PASSWORD: 'db-password',
  POSTGRES_SCHEMA: 'alerts',
  RABBITMQ_URL: 'amqp://user:password@rabbitmq:5672',
};

describe('AppModule', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, ...ENV };
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it('creates the table before listening, and closes RabbitMQ before PostgreSQL', async () => {
    const steps: string[] = [];
    // Slow on purpose: if the next step did not wait, the order would change.
    const step = (name: string) => async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      steps.push(name);
      return {};
    };
    const pool = { query: step('create table'), end: step('close PostgreSQL') };
    jest.mocked(Pool).mockImplementation(() => Object.assign(new EventEmitter(), pool) as never);
    const channel = Object.assign(new EventEmitter(), {
      assertExchange: jest.fn().mockResolvedValue({}),
      assertQueue: jest.fn().mockResolvedValue({}),
      bindQueue: jest.fn().mockResolvedValue({}),
      prefetch: jest.fn().mockResolvedValue({}),
      consume: jest.fn(async () => {
        steps.push('listen');
        return { consumerTag: 'tag-1' };
      }),
      cancel: step('stop listening'),
    });
    const connection = { createChannel: async () => channel, close: step('close RabbitMQ') };
    jest.mocked(connect).mockResolvedValue(Object.assign(new EventEmitter(), connection) as never);

    const app = (await Test.createTestingModule({ imports: [AppModule] }).compile()).createNestApplication();
    await app.init();
    await new Promise((resolve) => setImmediate(resolve));
    await app.close();

    expect(steps).toEqual(['create table', 'listen', 'stop listening', 'close RabbitMQ', 'close PostgreSQL']);
  });
});
