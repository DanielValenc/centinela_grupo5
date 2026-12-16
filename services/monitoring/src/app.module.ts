import { Module } from '@nestjs/common';
import { READING_REPOSITORY, ReadingRepositoryPort } from './application/ports/reading.repository.port';
import { GetMonitoringPointStatusUseCase } from './application/use-cases/get-monitoring-point-status.use-case';
import { IngestReadingUseCase } from './application/use-cases/ingest-reading.use-case';
import { TrafficLightRule } from './domain/services/traffic-light-rule';
import { loadMonitoringConfig, MONITORING_CONFIG, MonitoringConfig } from './infrastructure/config/monitoring.config';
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
      provide: TrafficLightRule,
      useFactory: (config: MonitoringConfig) => new TrafficLightRule(config.thresholds),
      inject: [MONITORING_CONFIG],
    },
    {
      provide: READING_REPOSITORY,
      useFactory: (config: MonitoringConfig) => new PostgresReadingRepository(config.postgres),
      inject: [MONITORING_CONFIG],
    },
    {
      provide: MqttReadingSubscriber,
      useFactory: (config: MonitoringConfig) => new MqttReadingSubscriber(config.mqtt),
      inject: [MONITORING_CONFIG],
    },
    {
      provide: IngestReadingUseCase,
      useFactory: (readings: ReadingRepositoryPort) => new IngestReadingUseCase(readings),
      inject: [READING_REPOSITORY],
    },
    {
      provide: GetMonitoringPointStatusUseCase,
      useFactory: (readings: ReadingRepositoryPort, rule: TrafficLightRule) =>
        new GetMonitoringPointStatusUseCase(readings, rule),
      inject: [READING_REPOSITORY, TrafficLightRule],
    },
    ReadingConsumer,
  ],
})
export class AppModule {}
