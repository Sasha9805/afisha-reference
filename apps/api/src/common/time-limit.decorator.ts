import { Reflector } from '@nestjs/core';

// @TimeLimit(60_000): this route may work longer than the others
export const TimeLimit = Reflector.createDecorator<number>();
