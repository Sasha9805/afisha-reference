import { PickType } from '@nestjs/swagger';
import { EventSummary } from '../../events/dto/events.response.js';
import { User } from '../entities/user.entity.js';

// what everybody may know about a person; these two fields only
export class PersonResponse extends PickType(User, ['id', 'name'] as const) {}

// version 2: the events are in GET /events?organizerId=, page by page
export class ProfileV2Response extends PersonResponse {
  eventsCount: number;
}

export class ProfileResponse extends PersonResponse {
  events: EventSummary[];
}

// what I know about myself (and an admin about anybody)
export class MeResponse extends PickType(User, [
  'id',
  'email',
  'name',
  'role',
  'createdAt',
] as const) {}
