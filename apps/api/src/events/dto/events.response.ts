import { PickType } from '@nestjs/swagger';
import { PersonResponse } from '../../users/dto/users.response.js';
import { Event } from '../entities/event.entity.js';

// Classes for the document and for the compiler. Nobody creates them: the
// handlers return entities, and TypeScript checks that the fields are there
export class EventSummary extends PickType(Event, [
  'id',
  'title',
  'description',
  'startsAt',
  'capacity',
  'status',
  'createdAt',
  'updatedAt',
  'coverUrl',
] as const) {}

export class EventResponse extends EventSummary {
  organizer: PersonResponse;
}

export class EventList {
  items: EventResponse[];
  count: number;
}

export class EventPage extends EventList {
  total: number;
  page: number;
  limit: number;
}
