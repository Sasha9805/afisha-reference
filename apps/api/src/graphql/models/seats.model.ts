import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Seats')
export class SeatsModel {
  @Field(() => Int)
  capacity: number;

  @Field(() => Int)
  taken: number;

  @Field(() => Int)
  free: number;
}
