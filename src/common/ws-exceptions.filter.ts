import { type ArgumentsHost, Catch, Logger } from '@nestjs/common';
import type { ExceptionFilter } from '@nestjs/common';
import type { Socket } from 'socket.io';
import { withoutParameters } from '../db/without-parameters.js';
import { describeError } from './describe-error.js';

// AllExceptionsFilter for a gateway: there is no response to write to.
// If the client waits for an answer, the answer is { error }
@Catch()
export class WsExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(WsExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const error = describeError(exception);
    if (error.statusCode >= 500) {
      this.logger.error(withoutParameters(exception));
    }

    const answer = host.getArgs().find((arg) => typeof arg === 'function');
    if (answer) answer({ error });
    else host.switchToWs().getClient<Socket>().emit('exception', { error });
  }
}
