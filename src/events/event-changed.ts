// an event that guests may see has another title, date, status …
export class EventChanged {
  static readonly event = 'event.changed';

  constructor(readonly eventId: number) {}
}
