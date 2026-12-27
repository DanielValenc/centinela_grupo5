import type { ClimaYSismos } from '../../domain/events/clima-y-sismos.event';
export interface EventPublisherPort {
  publish(event: ClimaYSismos): Promise<void>;
}
