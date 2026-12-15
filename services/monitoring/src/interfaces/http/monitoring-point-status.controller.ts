import { BadRequestException, Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { GetMonitoringPointStatusUseCase } from '../../application/use-cases/get-monitoring-point-status.use-case';
import { TrafficLight } from '../../domain/value-objects/traffic-light';

const MAX_READINGS = 100;

interface ReadingResponse {
  sensorId: string;
  type: string;
  value: number;
  timestamp: string;
}

interface MonitoringPointStatusResponse {
  pointId: string;
  status: TrafficLight;
  readings: ReadingResponse[];
}

@Controller('monitoring-points')
export class MonitoringPointStatusController {
  constructor(private readonly getStatus: GetMonitoringPointStatusUseCase) {}

  @Get(':pointId/status')
  async status(
    @Param('pointId') pointId: string,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<MonitoringPointStatusResponse> {
    if (limit < 1 || limit > MAX_READINGS) {
      throw new BadRequestException(`limit must be between 1 and ${MAX_READINGS}`);
    }

    const result = await this.getStatus.execute(pointId, limit);

    return {
      pointId: result.pointId,
      status: result.status,
      readings: result.readings.map((reading) => ({
        sensorId: reading.sensorId,
        type: reading.type,
        value: reading.value,
        timestamp: reading.timestamp.toISOString(),
      })),
    };
  }
}
