import { TrafficLightRule } from '../../domain/services/traffic-light-rule';
import { Reading } from '../../domain/value-objects/reading';
import { TrafficLight } from '../../domain/value-objects/traffic-light';
import { ReadingRepositoryPort } from '../ports/reading.repository.port';

export interface MonitoringPointStatus {
  pointId: string;
  status: TrafficLight;
  readings: Reading[];
}

export class GetMonitoringPointStatusUseCase {
  constructor(
    private readonly readings: ReadingRepositoryPort,
    private readonly trafficLightRule: TrafficLightRule,
  ) {}

  async execute(pointId: string, limit: number): Promise<MonitoringPointStatus> {
    const [latestPerSensor, recent] = await Promise.all([
      this.readings.findLatestPerSensor(pointId),
      this.readings.findRecent(pointId, limit),
    ]);

    return {
      pointId,
      status: this.trafficLightRule.evaluatePoint(latestPerSensor),
      readings: recent,
    };
  }
}
