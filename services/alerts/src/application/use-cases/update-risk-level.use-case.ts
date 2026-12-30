import { MeasurementType } from '../../domain/value-objects/measurement-type';
import { LoggerPort } from '../ports/logger.port';

export interface UpdateRiskLevelCommand {
  eventId: string;
  pointId: string;
  sensorId: string;
  type: MeasurementType;
  value: number;
  unit: string;
  deviation: number | null;
  timestamp: Date;
}

export class UpdateRiskLevelUseCase {
  constructor(private readonly logger: LoggerPort) {}

  /** For now it only logs the reading: the risk is not calculated yet. */
  async execute(command: UpdateRiskLevelCommand): Promise<void> {
    this.logger.log(
      `Reading received: eventId=${command.eventId} pointId=${command.pointId} sensorId=${command.sensorId} ` +
        `type=${command.type} value=${command.value} unit=${command.unit} deviation=${command.deviation} ` +
        `timestamp=${command.timestamp.toISOString()}`,
    );
  }
}
