import { Logger, Module } from '@nestjs/common';
import { EVENT_PUBLISHER, EventPublisherPort } from './application/ports/event-publisher.port';
import { READING_REPOSITORY, ReadingRepositoryPort } from './application/ports/reading.repository.port';
import { GetMonitoringPointStatusUseCase } from './application/use-cases/get-monitoring-point-status.use-case';
import { IngestReadingUseCase } from './application/use-cases/ingest-reading.use-case';
import { OverflowHeight } from './domain/value-objects/overflow-height';
import { loadMonitoringConfig, MONITORING_CONFIG, MonitoringConfig } from './infrastructure/config/monitoring.config';
import { RabbitMqEventPublisher } from './infrastructure/messaging/rabbitmq-event-publisher';
import { MqttReadingSubscriber } from './infrastructure/mqtt/mqtt-reading.subscriber';
import { PostgresReadingRepository } from './infrastructure/persistence/postgres-reading.repository';
import { HealthController } from './interfaces/http/health.controller';
import { MonitoringPointStatusController } from './interfaces/http/monitoring-point-status.controller';
import { ReadingConsumer } from './interfaces/mqtt/reading.consumer';

@Module({
  controllers: [HealthController, MonitoringPointStatusController],
  providers: [
    { provide: MONITORING_CONFIG, useFactory: () => loadMonitoringConfig() },
    {
      provide: READING_REPOSITORY,
      useFactory: (config: MonitoringConfig) => new PostgresReadingRepository(config.postgres),
      inject: [MONITORING_CONFIG],
    },
    {
      provide: EVENT_PUBLISHER,
      useFactory: (config: MonitoringConfig) => new RabbitMqEventPublisher(config.rabbitmq),
      inject: [MONITORING_CONFIG],
    },
    {
      provide: MqttReadingSubscriber,
      useFactory: (config: MonitoringConfig) => new MqttReadingSubscriber(config.mqtt),
      inject: [MONITORING_CONFIG],
    },
    {
      provide: IngestReadingUseCase,
      useFactory: (readings: ReadingRepositoryPort, events: EventPublisherPort, config: MonitoringConfig) =>
        new IngestReadingUseCase(
          readings,
          events,
          new OverflowHeight(config.overflowHeightMeters),
          new Logger(IngestReadingUseCase.name),
        ),
      inject: [READING_REPOSITORY, EVENT_PUBLISHER, MONITORING_CONFIG],
    },
    {
      provide: GetMonitoringPointStatusUseCase,
      useFactory: (readings: ReadingRepositoryPort) => new GetMonitoringPointStatusUseCase(readings),
      inject: [READING_REPOSITORY],
    },
    ReadingConsumer,
  ],
})
export class AppModule {}
