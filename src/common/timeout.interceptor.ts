import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Observable, throwError, timeout } from 'rxjs';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  constructor(private readonly ms: number) {}

  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(
      timeout({
        first: this.ms,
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
