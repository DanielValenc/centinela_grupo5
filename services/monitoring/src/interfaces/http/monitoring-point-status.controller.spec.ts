import { ReadingRepositoryPort } from '../../application/ports/reading.repository.port';
import { GetMonitoringPointStatusUseCase } from '../../application/use-cases/get-monitoring-point-status.use-case';
import { Reading } from '../../domain/value-objects/reading';
import { MonitoringPointStatusController } from './monitoring-point-status.controller';

describe('MonitoringPointStatusController', () => {
  it('responds only with the point and its recent readings', async () => {
    const readings = [
      Reading.create({
        pointId: 'point-1',
        sensorId: 's2',
        type: 'crack',
        value: 6,
        timestamp: new Date('2026-12-23T10:01:00.000Z'),
      }),
      Reading.create({
        pointId: 'point-1',
        sensorId: 's1',
        type: 'inclination',
        value: -0.1,
        timestamp: new Date('2026-12-23T10:00:00.000Z'),
      }),
    ];
    const repository: jest.Mocked<ReadingRepositoryPort> = {
      save: jest.fn(),
      findRecent: jest.fn().mockResolvedValue(readings),
    };
    const controller = new MonitoringPointStatusController(new GetMonitoringPointStatusUseCase(repository));

    const response = await controller.status('point-1', 7);

    // toStrictEqual also rejects extra keys, even when they are undefined.
    expect(response).toStrictEqual({
      pointId: 'point-1',
      readings: [
        { sensorId: 's2', type: 'crack', value: 6, timestamp: '2026-12-23T10:01:00.000Z' },
        { sensorId: 's1', type: 'inclination', value: -0.1, timestamp: '2026-12-23T10:00:00.000Z' },
      ],
    });
    expect(repository.findRecent).toHaveBeenCalledTimes(1);
    expect(repository.findRecent).toHaveBeenCalledWith('point-1', 7);
  });
});
