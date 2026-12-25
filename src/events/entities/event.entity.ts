export type EventStatus = 'draft' | 'published' | 'cancelled';

export class Event {
  id: number;
  title: string;
  description: string;
  startsAt: Date;
  capacity: number;
  status: EventStatus;
  createdAt: Date;
}
