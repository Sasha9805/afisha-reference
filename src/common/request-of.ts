import type { ExecutionContext } from '@nestjs/common';
import { type GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import type { Request, Response } from 'express';

interface GqlContext {
  req: Request;
}

// The HTTP request behind a route or behind a resolver. For a resolver
// switchToHttp().getRequest() is `undefined`: its arguments are others
export function requestOf(context: ExecutionContext): Request {
  if (context.getType<GqlContextType>() !== 'graphql') {
    return context.switchToHttp().getRequest<Request>();
  }
  return GqlExecutionContext.create(context).getContext<GqlContext>().req;
}

// Express keeps the response in the request
export const responseOf = (context: ExecutionContext): Response =>
  requestOf(context).res!;
