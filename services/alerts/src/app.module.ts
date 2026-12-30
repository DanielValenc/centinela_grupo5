import { Logger, Module } from '@nestjs/common';
import { PROCESSED_EVENT_REPOSITORY, ProcessedEventRepositoryPort } from './application/ports/processed-event.repository.port';
import { UpdateRiskLevelUseCase } from './application/use-cases/update-risk-level.use-case';
import { ALERTS_CONFIG, AlertsConfig, loadAlertsConfig } from './infrastructure/config/alerts.config';
import { RabbitMqReadingSubscriber } from './infrastructure/messaging/rabbitmq-reading.subscriber';
import { PostgresProcessedEventRepository } from './infrastructure/persistence/postgres-processed-event.repository';
import { HealthController } from './interfaces/http/health.controller';
import { ReadingConsumer } from './interfaces/messaging/reading.consumer';

@Module({
  controllers: [HealthController],
  providers: [
    { provide: ALERTS_CONFIG, useFactory: () => loadAlertsConfig() },
    {
      provide: PROCESSED_EVENT_REPOSITORY,
      useFactory: (config: AlertsConfig) => new PostgresProcessedEventRepository(config.postgres),
      inject: [ALERTS_CONFIG],
    },
    {
      provide: RabbitMqReadingSubscriber,
      useFactory: (config: AlertsConfig) => new RabbitMqReadingSubscriber(config.rabbitmq),
      inject: [ALERTS_CONFIG],
    },
    {
      provide: UpdateRiskLevelUseCase,
      useFactory: () => new UpdateRiskLevelUseCase(new Logger(UpdateRiskLevelUseCase.name)),
    },
    {
      provide: ReadingConsumer,
      useFactory: (
        subscriber: RabbitMqReadingSubscriber,
        processedEvents: ProcessedEventRepositoryPort,
        updateRiskLevel: UpdateRiskLevelUseCase,
      ) => new ReadingConsumer(subscriber, processedEvents, updateRiskLevel),
      inject: [RabbitMqReadingSubscriber, PROCESSED_EVENT_REPOSITORY, UpdateRiskLevelUseCase],
    },
  ],
})
export class AppModule {}
