import { Args, Context, ID, Mutation, Resolver } from '@nestjs/graphql';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { EventsService } from '../events/events.service.js';
import { RegistrationsService } from '../registrations/registrations.service.js';
import type { GraphQLContext } from './graphql-context.js';
import { EventModel } from './models/event.model.js';
import { RegistrationModel } from './models/registration.model.js';

// no decorator of access: closed for guests, as every new route
@Resolver()
export class RegistrationsResolver {
  constructor(
    private readonly registrations: RegistrationsService,
    private readonly events: EventsService,
  ) {}

  @Mutation(() => RegistrationModel, { nullable: true })
  async register(
    @Args('eventId', { type: () => ID }, ParseIdPipe) eventId: number,
    @CurrentUser() user: AuthUser,
    @Context() { taken }: GraphQLContext,
  ): Promise<RegistrationModel> {
    const { id, createdAt } = await this.registrations.register(eventId, user);
    taken.clear(eventId); // the number in the memory of the loader is old now
    return { id, createdAt, event: await this.events.findOne(eventId, user) };
  }

  @Mutation(() => EventModel, { nullable: true })
  async cancelRegistration(
    @Args('eventId', { type: () => ID }, ParseIdPipe) eventId: number,
    @CurrentUser() user: AuthUser,
    @Context() { taken }: GraphQLContext,
  ): Promise<EventModel> {
    await this.registrations.cancel(eventId, user.id);
    taken.clear(eventId);
    return this.events.findOne(eventId, user);
  }
}
