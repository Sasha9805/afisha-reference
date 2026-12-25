import { Catch, Logger, type RpcExceptionFilter } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { type Observable, throwError } from 'rxjs';
import { describeError } from '../common/describe-error.js';

// AllExceptionsFilter for messages. The error is not written into a response:
// it is returned, and Nest sends it to the one who asked
@Catch()
export class RpcErrorsFilter implements RpcExceptionFilter<unknown> {
  private readonly logger = new Logger(RpcErrorsFilter.name);

  catch(exception: unknown): Observable<never> {
    if (exception instanceof RpcException) {
      return throwError(() => exception.getError());
    }
    const error = describeError(exception);
    if (error.statusCode >= 500) this.logger.error(exception);
    return throwError(() => error);
  }
}
