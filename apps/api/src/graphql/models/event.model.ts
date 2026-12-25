import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import {
  EVENT_STATUSES,
  type EventStatus,
} from '../../events/entities/event.entity.js';

// GraphQL wants an object, and our list of statuses is an array
const EventStatusEnum = Object.fromEntries(
  EVENT_STATUSES.map((status) => [status, status]),
);
registerEnumType(EventStatusEnum, { name: 'EventStatus' });
export { EventStatusEnum };

@ObjectType('Person')
export class PersonModel {
  @Field(() => ID)
  id: number;

  @Field()
  name: string;
}

// What a client of GraphQL may see. The entity stays without GraphQL: a new
// column must not become public by itself
@ObjectType('Event')
export class EventModel {
  @Field(() => ID)
  id: number;

  @Field()
  title: string;

  @Field()
  description: string;

  @Field()
  startsAt: Date;

  @Field(() => Int)
  capacity: number;

  @Field(() => EventStatusEnum)
  status: EventStatus;

  @Field(() => String, { nullable: true })
  coverUrl: string | null;

  @Field(() => PersonModel)
  organizer: PersonModel;
}

@ObjectType('EventPage')
export class EventPageModel {
  @Field(() => [EventModel])
  items: EventModel[];

  @Field(() => Int)
  total: number;
}
