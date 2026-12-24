import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ReadingRepositoryPort } from '../../application/ports/reading.repository.port';
import { IngestReadingUseCase } from '../../application/use-cases/ingest-reading.use-case';
import { MqttReadingSubscriber } from '../../infrastructure/mqtt/mqtt-reading.subscriber';
import { ReadingConsumer } from './reading.consumer';

// Ejemplos compartidos con el simulador (simulator/tests/test_readings_contract.py).
const EXAMPLES_DIR = join(__dirname, '../../../../../contracts/readings/examples');
const exampleFiles = readdirSync(EXAMPLES_DIR).filter((file) => file.endsWith('.json'));

describe('Readings contract', () => {
  it('has the inclination and crack examples', () => {
    expect(exampleFiles).toEqual(expect.arrayContaining(['inclination.json', 'crack.json']));
  });

  it.each(exampleFiles)('stores the reading of %s', async (file) => {
    const payload = readFileSync(join(EXAMPLES_DIR, file));
    const example = JSON.parse(payload.toString());
    const save = jest.fn<Promise<void>, Parameters<ReadingRepositoryPort['save']>>().mockResolvedValue();
    const repository: ReadingRepositoryPort = { save, findRecent: jest.fn() };
    const consumer = new ReadingConsumer({} as MqttReadingSubscriber, new IngestReadingUseCase(repository));

    await consumer.handle('centinela/points/point-1/readings', payload);

    expect(example.type).toBe(basename(file, '.json'));
    // handle no lanza errores: si descarta la lectura, solo se nota en que save no se llamó.
    expect(save).toHaveBeenCalledTimes(1);
    const saved = save.mock.calls[0][0];
    expect({ ...saved, timestamp: saved.timestamp.toISOString() }).toEqual({ pointId: 'point-1', ...example });
  });
});
