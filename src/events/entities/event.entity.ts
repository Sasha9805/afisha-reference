import { Exclude } from 'class-transformer';

export const EVENT_STATUSES = ['draft', 'published', 'cancelled'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export class Event {
  id: number;
  title: string;
  description: string;
  startsAt: Date;
  capacity: number;
  status: EventStatus;
  createdAt: Date;

  @Exclude()
  internalNote?: string;
}
