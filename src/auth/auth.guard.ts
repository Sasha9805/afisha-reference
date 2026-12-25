import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TokenExpiredError } from '@nestjs/jwt';
import type { Request } from 'express';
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
    // when the connection is opened
    if (context.getType() === 'ws') return true;
    if (this.isMarked(IS_PUBLIC, context)) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();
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
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Log in first', {
        errorCode: 'TOKEN_MISSING',
      });
    }
    try {
      return await this.tokens.verifyAccess(token);
    } catch (error) {
      // the mobile app must tell «refresh the token» from «log in again»
      const expired = error instanceof TokenExpiredError;
      throw new UnauthorizedException(
        expired ? 'The token has expired' : 'The token is not valid',
        { errorCode: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' },
      );
    }
  }
}
