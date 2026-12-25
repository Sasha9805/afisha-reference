import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

// TEMPORARY, until the auth topic: whoever sends `X-User-Id: 1` acts as user 1
export const ActingUserId = createParamDecorator(
  (header: string, context: ExecutionContext) =>
    context.switchToHttp().getRequest<Request>().get(header),
);
