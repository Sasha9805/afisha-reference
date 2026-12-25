import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { requestOf } from '../common/request-of.js';
import type { RequestWithUser } from './auth.guard.js';
import { Roles } from './roles.decorator.js';

// runs after AuthGuard: it needs request.user
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride(Roles, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) return true;

    const { user } = requestOf(context) as RequestWithUser;
    if (user && !roles.includes(user.role)) return true;
    throw new ForbiddenException(`Only for: ${roles.join(', ')}`, {
      errorCode: 'ROLE_NOT_ALLOWED',
    });
  }
}
