export type Stale = { isStale: boolean };
export function markStale<T extends Stale>(item: T): T {
  return { ...item, isStale: true };
}
