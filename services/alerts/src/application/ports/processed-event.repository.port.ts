export const PROCESSED_EVENT_REPOSITORY = Symbol('ProcessedEventRepositoryPort');

export interface ProcessedEventRepositoryPort {
  /**
   * Runs the work only if the event is new, and returns whether it ran.
   * If the work fails, the event is not marked as processed and the error is thrown.
   */
  runOnce(eventId: string, work: () => Promise<void>): Promise<boolean>;
}
