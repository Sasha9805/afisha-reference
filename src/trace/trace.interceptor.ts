import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class TraceInterceptor implements NestInterceptor {
  private readonly logger = new Logger('3 interceptor');

  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    this.logger.log('before the handler');

    return next.handle().pipe(
      tap({
        next: (value) =>
          this.logger.log(`after the handler: ${JSON.stringify(value)}`),
        error: (error: Error) =>
          this.logger.log(`after an error: ${error.message}`),
      }),
    );
  }
}
