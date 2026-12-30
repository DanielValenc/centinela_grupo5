import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OverflowHeight } from '../../domain/value-objects/overflow-height';
import { InvalidReadingError, ReadingProps } from '../../domain/value-objects/reading';
import { IngestReadingUseCase } from './ingest-reading.use-case';

const EXAMPLE_FILE = join(__dirname, '../../../../../contracts/events/examples/lectura-registrada.json');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const WATER_LEVEL: ReadingProps = {
  pointId: 'demo-point-1',
  sensorId: 'water_level-sensor-1',
  type: 'water_level',
  value: 0.8,
  timestamp: new Date('2026-12-23T15:00:00.000Z'),
};

describe('IngestReadingUseCase', () => {
  const save = jest.fn();
  const publish = jest.fn();
  const error = jest.fn();
  const useCase = new IngestReadingUseCase(
    { save, findRecent: jest.fn() },
    { publish },
    new OverflowHeight(2),
    { error },
  );
  const publishedEvent = (call = 0) => JSON.parse(JSON.stringify(publish.mock.calls[call][1]));

  beforeEach(() => {
    jest.resetAllMocks();
    save.mockResolvedValue(undefined);
    publish.mockResolvedValue(undefined);
  });

  it('publishes one event, only after the reading is saved', async () => {
    let finishSaving = () => {};
    save.mockReturnValue(new Promise<void>((resolve) => (finishSaving = resolve)));

    const result = useCase.execute(WATER_LEVEL);
    await new Promise(setImmediate);
    expect(save).toHaveBeenCalledTimes(1);
    expect(publish).not.toHaveBeenCalled();

    finishSaving();
    await result;
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledWith('LecturaRegistrada', expect.anything());
    expect(error).not.toHaveBeenCalled();
  });

  it('publishes the event of the contract example', async () => {
    const example = JSON.parse(readFileSync(EXAMPLE_FILE, 'utf8'));

    await useCase.execute(WATER_LEVEL);

    expect(publishedEvent()).toEqual({ ...example, eventId: expect.stringMatching(UUID) });
  });

  it('publishes 1.6 meters of water as 80 % and saves the meters', async () => {
    await useCase.execute({ ...WATER_LEVEL, value: 1.6 });

    expect(publishedEvent()).toMatchObject({ value: 80, unit: '%' });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ value: 1.6 }));
  });

  it.each([
    ['inclination', -0.12, 'deg'],
    ['crack', 0.35, 'mm'],
    ['soil_moisture', 45.5, '%'],
    ['rain', 6.5, 'mm'],
  ])('publishes %s with its unit and the same value', async (type, value, unit) => {
    await useCase.execute({ ...WATER_LEVEL, type, value });

    expect(publishedEvent()).toMatchObject({ type, value, unit });
  });

  it('gives each reading its own eventId', async () => {
    await useCase.execute(WATER_LEVEL);
    await useCase.execute(WATER_LEVEL);

    expect(publishedEvent(0).eventId).not.toBe(publishedEvent(1).eventId);
  });

  it('keeps the saved reading and logs the failure when the event is not published', async () => {
    publish.mockRejectedValue(new Error('RabbitMQ is not connected'));

    await expect(useCase.execute(WATER_LEVEL)).resolves.toMatchObject(WATER_LEVEL);

    expect(save).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledTimes(1);
    const [message] = error.mock.calls[0];
    expect(message).toContain('Reading saved but event not confirmed');
    expect(message).toContain(`eventId=${publishedEvent().eventId}`);
    expect(message).toContain('pointId=demo-point-1');
    expect(message).toContain('sensorId=water_level-sensor-1');
    expect(message).toContain('reason=RabbitMQ is not connected');
  });

  it('fails without publishing when the reading is not saved', async () => {
    save.mockRejectedValue(new Error('database is down'));

    await expect(useCase.execute(WATER_LEVEL)).rejects.toThrow('database is down');

    expect(publish).not.toHaveBeenCalled();
  });

  it('does not save or publish an invalid reading', async () => {
    await expect(useCase.execute({ ...WATER_LEVEL, type: 'vibration' })).rejects.toThrow(InvalidReadingError);

    expect(save).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });
});
