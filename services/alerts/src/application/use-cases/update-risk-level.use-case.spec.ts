import { UpdateRiskLevelUseCase } from './update-risk-level.use-case';

describe('UpdateRiskLevelUseCase', () => {
  it('logs the reading', async () => {
    const log = jest.fn();

    await new UpdateRiskLevelUseCase({ log }).execute({
      eventId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      pointId: 'point-1',
      sensorId: 's1',
      type: 'water_level',
      value: 40,
      unit: '%',
      deviation: null,
      timestamp: new Date('2026-12-23T15:00:00.000Z'),
    });

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      'Reading received: eventId=3f2504e0-4f89-41d3-9a0c-0305e82c3301 pointId=point-1 sensorId=s1 ' +
        'type=water_level value=40 unit=% deviation=null timestamp=2026-12-23T15:00:00.000Z',
    );
  });
});
