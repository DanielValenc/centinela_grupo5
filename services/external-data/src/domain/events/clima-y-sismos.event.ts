import type { Rainfall } from '../entities/rainfall';
import type { Earthquake } from '../entities/earthquake';

export type ClimaYSismos = (Rainfall | Omit<Earthquake, 'id'>) & { eventId: string };
export function toEvent(item: Rainfall | Earthquake): ClimaYSismos {
  const eventId = crypto.randomUUID();
  if (item.kind === 'rainfall') return { ...item, eventId };
  const { id, ...event } = item;
  return { ...event, eventId };
}
