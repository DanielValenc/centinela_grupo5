import { Injectable, Logger, Module, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { HealthController } from './interfaces/http/health.controller';
import { FetchRainfallAndEarthquakesUseCase } from './application/use-cases/fetch-rainfall-and-earthquakes.use-case';
import { InamhiRainfallSource } from './infrastructure/sources/inamhi-rainfall.source';
import { IgEpnEarthquakeSource } from './infrastructure/sources/ig-epn-earthquake.source';
import { PostgresRainfallRepository } from './infrastructure/persistence/postgres-rainfall.repository';
import { PostgresEarthquakeRepository } from './infrastructure/persistence/postgres-earthquake.repository';
import { RabbitMqEventPublisher } from './infrastructure/messaging/rabbitmq-event-publisher';

@Injectable()
class ExternalDataWorker implements OnModuleInit, OnModuleDestroy {
  private logger = new Logger(ExternalDataWorker.name);
  private timer?: NodeJS.Timeout;
  private stopped = false;
  private imported = false;
  private db = new Pool({
    host: process.env.POSTGRES_HOST, port: Number(process.env.POSTGRES_PORT || 5432),
    database: process.env.POSTGRES_DB, user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD, connectionTimeoutMillis: 10000,
    query_timeout: 30000,
  });
  private rain = new PostgresRainfallRepository(this.db);
  private quakes = new PostgresEarthquakeRepository(this.db);
  private weather = new InamhiRainfallSource();

  onModuleInit() {
    this.db.on('error', (err: Error) => this.logger.error(err.message));
    void this.poll();
  }

  private async poll() {
    const start = Date.now();
    let delay = 3600000;
    try {
      const publisher = new RabbitMqEventPublisher(process.env.RABBITMQ_URL || '');
      await Promise.all([this.rain.initialize(), this.quakes.initialize(), publisher.initialize()]);
      const task = new FetchRainfallAndEarthquakesUseCase(this.weather,
        new IgEpnEarthquakeSource(), this.rain, this.quakes, publisher);
      await task.execute().catch((err: AggregateError) => {
        this.logger.warn(err.errors.map(e => e.message).join(', '));
      });
      if (!this.imported) {
        try {
          await this.rain.save(await this.weather.history());
          this.imported = true;
        } catch { this.logger.warn('INAMHI histórico no disponible'); }
      }
    } catch (err) {
      this.logger.warn('Error de inicialización. Reintento en 30 segundos.');
      delay = 30000;
    }
    if (!this.stopped) this.timer = setTimeout(() => void this.poll(),
      Math.max(1000, delay - (Date.now() - start)));
  }

  async onModuleDestroy() {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.db.end();
  }
}

@Module({ controllers: [HealthController], providers: [ExternalDataWorker] })
export class AppModule {}
