import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, throwError, timeout } from 'rxjs';
import { TimeLimit } from './time-limit.decorator.js';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  private readonly reflector = new Reflector();

  constructor(private readonly ms: number) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ms = this.reflector.get(TimeLimit, context.getHandler()) ?? this.ms;
    return next.handle().pipe(
      timeout({
        first: ms,
        with: () =>
          throwError(
            () =>
              new ServiceUnavailableException('The server is too slow', {
                errorCode: 'TIMEOUT',
              }),
          ),
      }),
    );
  }
}
