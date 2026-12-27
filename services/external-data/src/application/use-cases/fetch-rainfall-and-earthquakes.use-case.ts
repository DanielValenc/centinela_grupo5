import type { RainfallSourcePort } from '../ports/rainfall-source.port';
import type { EarthquakeSourcePort } from '../ports/earthquake-source.port';
import type { RainfallRepositoryPort } from '../ports/rainfall.repository.port';
import type { EarthquakeRepositoryPort } from '../ports/earthquake.repository.port';
import type { EventPublisherPort } from '../ports/event-publisher.port';
import type { Earthquake } from '../../domain/entities/earthquake';
import type { Rainfall } from '../../domain/entities/rainfall';
import { markStale } from '../../domain/value-objects/stale';
import { toEvent } from '../../domain/events/clima-y-sismos.event';

export class FetchRainfallAndEarthquakesUseCase {
  constructor(
    private rain: RainfallSourcePort, private quakes: EarthquakeSourcePort,
    private rainfall: RainfallRepositoryPort, private earthquakes: EarthquakeRepositoryPort,
    private publisher: EventPublisherPort,
  ) {}

  async execute() {
    const results = await Promise.allSettled([
      this.collect<Rainfall>(this.rain, this.rainfall),
      this.collect<Earthquake>(this.quakes, this.earthquakes),
    ]);
    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length) throw new AggregateError(failures.map(r => r.reason), 'Consulta incompleta');
  }

  private async collect<T extends Rainfall | Earthquake>(
    source: { fetch(): Promise<T[]> },
    repo: { save(items: T[]): Promise<void>; latest(): Promise<T | undefined> },
  ) {
    let items: T[];
    try {
      items = await source.fetch();
      if (!items.length) throw new Error('Sin observaciones');
    } catch (error) {
      const previous = await repo.latest();
      if (!previous) throw error;
      return this.publisher.publish(toEvent(markStale(previous)));
    }
    const previous = await repo.latest();
    await repo.save(items);
    // IA recibe todo lo ocurrido desde la consulta anterior. Sin novedades, la última observación.
    const latest = items.reduce((a, b) => a.timestamp > b.timestamp ? a : b);
    const fresh = previous ? items.filter(x => x.timestamp > previous.timestamp) : [];
    for (const item of fresh.length ? fresh : [latest]) await this.publisher.publish(toEvent(item));
  }
}
