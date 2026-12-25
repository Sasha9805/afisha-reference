import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { requestOf } from '../common/request-of.js';
import type { AuthUser } from './auth-user.js';
import { IS_AUTH_OPTIONAL } from './optional-auth.decorator.js';
import { IS_PUBLIC } from './public.decorator.js';
import { TokenService } from './token.service.js';

export type RequestWithUser = Request & { user?: AuthUser };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // a message in a WebSocket has no headers: the gateway checks who it is
    // when the connection is opened (SocketAuth)
    if (context.getType() === 'ws') return true;
    if (this.isMarked(IS_PUBLIC, context)) return true;

    const request: RequestWithUser = requestOf(context);
    const isGuest = !request.get('authorization');
    if (isGuest && this.isMarked(IS_AUTH_OPTIONAL, context)) return true;

    request.user = await this.authenticate(request);
    return true;
  }

  // the method first, then the class
  private isMarked(key: string, context: ExecutionContext): boolean {
    return !!this.reflector.getAllAndOverride<boolean>(key, [
      context.getHandler(),
      context.getClass(),
    ]);
  }

  private async authenticate(request: Request): Promise<AuthUser> {
    const [scheme, token] = request.get('authorization')?.split(' ') ?? [];
    const isBearer = scheme?.toLowerCase() === 'bearer';
    const { user } = await this.tokens.authenticate(
      isBearer ? token : undefined,
    );
    return user;
  }
}
