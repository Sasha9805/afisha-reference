import { Field, ID, ObjectType } from '@nestjs/graphql';
import { EventModel } from './event.model.js';

@ObjectType('Registration')
export class RegistrationModel {
  @Field(() => ID)
  id: number;

  @Field()
  createdAt: Date;

  // the client sees at once how many seats are left
  @Field(() => EventModel)
  event: EventModel;
}
