import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ReadingRepositoryPort } from '../../application/ports/reading.repository.port';
import { IngestReadingUseCase } from '../../application/use-cases/ingest-reading.use-case';
import { MEASUREMENT_TYPES } from '../../domain/value-objects/measurement-type';
import { OverflowHeight } from '../../domain/value-objects/overflow-height';
import { MqttReadingSubscriber } from '../../infrastructure/mqtt/mqtt-reading.subscriber';
import { ReadingConsumer } from './reading.consumer';

// Ejemplos compartidos con el simulador (simulator/tests/test_readings_contract.py).
const EXAMPLES_DIR = join(__dirname, '../../../../../contracts/readings/examples');
const exampleFiles = readdirSync(EXAMPLES_DIR).filter((file) => file.endsWith('.json'));

function createConsumer() {
  const save = jest.fn<Promise<void>, Parameters<ReadingRepositoryPort['save']>>().mockResolvedValue();
  const repository: ReadingRepositoryPort = { save, findRecent: jest.fn() };
  const useCase = new IngestReadingUseCase(
    repository,
    { publish: jest.fn().mockResolvedValue(undefined) },
    new OverflowHeight(2),
    { error: jest.fn() },
  );
  const consumer = new ReadingConsumer({} as MqttReadingSubscriber, useCase);
  return { consumer, save };
}

describe('Readings contract', () => {
  it('has exactly one example per measurement type', () => {
    expect([...exampleFiles].sort()).toEqual(MEASUREMENT_TYPES.map((type) => `${type}.json`).sort());
  });

  it.each(exampleFiles)('stores the reading of %s', async (file) => {
    const payload = readFileSync(join(EXAMPLES_DIR, file));
    const example = JSON.parse(payload.toString());
    const { consumer, save } = createConsumer();

    await consumer.handle('centinela/points/point-1/readings', payload);

    expect(example.type).toBe(basename(file, '.json'));
    // handle no lanza errores: si descarta la lectura, solo se nota en que save no se llamó.
    expect(save).toHaveBeenCalledTimes(1);
    const saved = save.mock.calls[0][0];
    expect({ ...saved, timestamp: saved.timestamp.toISOString() }).toEqual({ pointId: 'point-1', ...example });
  });

  it('discards a vibration reading', async () => {
    // Un ejemplo válido en el que solo cambia el tipo.
    const example = JSON.parse(readFileSync(join(EXAMPLES_DIR, 'crack.json'), 'utf8'));
    const { consumer, save } = createConsumer();

    await consumer.handle(
      'centinela/points/point-1/readings',
      Buffer.from(JSON.stringify({ ...example, type: 'vibration' })),
    );

    expect(save).not.toHaveBeenCalled();
  });
});
