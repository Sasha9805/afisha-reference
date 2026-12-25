import { ArgsType, Field, Int } from '@nestjs/graphql';
import { ListEventsQuery } from '../events/dto/list-events.query.js';
import type { EventStatus } from '../events/entities/event.entity.js';
import { EventStatusEnum } from './models/event.model.js';

// The rules (@Min, @Max, @Length …) come from the class of REST; here is only
// what GraphQL has to know. Not all filters are shown on purpose
@ArgsType()
export class EventsArgs extends ListEventsQuery {
  @Field(() => EventStatusEnum, { nullable: true })
  declare status?: EventStatus;

  @Field(() => String, { nullable: true })
  declare q?: string;

  @Field(() => Int, { defaultValue: 1 })
  declare page: number;

  @Field(() => Int, { defaultValue: 20 })
  declare limit: number;
}
