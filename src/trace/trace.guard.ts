import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { Request } from 'express';

@Injectable()
export class TraceGuard implements CanActivate {
  private readonly logger = new Logger('2 guard');

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const allowed = request.query.deny === undefined;

    this.logger.log(
      `next is ${context.getClass().name}.${context.getHandler().name}, allowed: ${allowed}`,
    );
    return allowed;
  }
}
