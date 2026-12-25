import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Handler');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const name = `${context.getClass().name}.${context.getHandler().name}`;
    const startedAt = performance.now();
    const duration = () => `${(performance.now() - startedAt).toFixed(1)} ms`;

    return next.handle().pipe(
      tap({
        next: () => this.logger.debug(`${name} done in ${duration()}`),
        error: (error: Error) =>
          this.logger.debug(
            `${name} failed in ${duration()}: ${error.message}`,
          ),
      }),
    );
  }
}
