import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerLimitDetail } from '@nestjs/throttler';
import type { Socket } from 'socket.io';
import { requestOf, responseOf } from '../common/request-of.js';

@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  // for a gateway «the request» is the socket, and it has no `ip`: without this
  // all clients of the world would share one counter
  protected getRequestResponse(context: ExecutionContext) {
    if (context.getType() !== 'ws') {
      return { req: requestOf(context), res: responseOf(context) };
    }
    const { handshake } = context.switchToWs().getClient<Socket>();
    return { req: { ip: handshake.address }, res: {} };
  }

  protected async throwThrottlingException(
    context: ExecutionContext,
    { timeToBlockExpire }: ThrottlerLimitDetail,
  ): Promise<void> {
    if (context.getType() !== 'ws') {
      // for a named limit the package writes «Retry-After-login»,
      // and no client knows such a header
      responseOf(context).header('Retry-After', String(timeToBlockExpire));
    }
    throw new HttpException(
      `Too many requests, try again in ${timeToBlockExpire} s`,
      HttpStatus.TOO_MANY_REQUESTS,
      { errorCode: 'TOO_MANY_REQUESTS' },
    );
  }
}
