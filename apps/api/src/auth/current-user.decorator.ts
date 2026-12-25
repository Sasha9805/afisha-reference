import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { requestOf } from '../common/request-of.js';
import type { RequestWithUser } from './auth.guard.js';

// what AuthGuard put into the request; undefined on a @Public() route
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    (requestOf(context) as RequestWithUser).user,
);
