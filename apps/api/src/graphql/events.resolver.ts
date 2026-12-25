import {
  Args,
  Context,
  ID,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { OptionalAuth } from '../auth/optional-auth.decorator.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { EventsService } from '../events/events.service.js';
import { toSeats } from '../registrations/to-seats.js';
import { EventsArgs } from './events.args.js';
import type { GraphQLContext } from './graphql-context.js';
import { EventModel, EventPageModel } from './models/event.model.js';
import { SeatsModel } from './models/seats.model.js';

// A controller for GraphQL: the same service, the same rules
@Resolver(() => EventModel)
export class EventsResolver {
  constructor(private readonly eventsService: EventsService) {}

  @OptionalAuth()
  @Query(() => EventPageModel)
  events(
    @Args() args: EventsArgs,
    @CurrentUser() user?: AuthUser,
  ): Promise<EventPageModel> {
    return this.eventsService.findAll(args, user);
  }

  // nullable: one missing event must not destroy the rest of the query
  @OptionalAuth()
  @Query(() => EventModel, { nullable: true })
  event(
    @Args('id', { type: () => ID }, ParseIdPipe) id: number,
    @CurrentUser() user?: AuthUser,
  ): Promise<EventModel> {
    return this.eventsService.findOne(id, user);
  }

  // called for every event of the answer, but only if `seats` is asked for
  @ResolveField(() => SeatsModel)
  async seats(
    @Parent() { id, capacity }: EventModel,
    @Context() { taken }: GraphQLContext,
  ): Promise<SeatsModel> {
    return toSeats(capacity, await taken.load(id));
  }
}
