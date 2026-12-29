export const EVENT_PUBLISHER = Symbol('EventPublisherPort');

export type EventName = 'LecturaRegistrada';

export interface PublishableEvent {
  eventId: string;
}

export interface EventPublisherPort {
  publish(name: EventName, event: PublishableEvent): Promise<void>;
}
