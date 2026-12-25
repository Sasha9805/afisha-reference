import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerLimitDetail } from '@nestjs/throttler';
import type { Response } from 'express';

@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  protected async throwThrottlingException(
    context: ExecutionContext,
    { timeToBlockExpire }: ThrottlerLimitDetail,
  ): Promise<void> {
    // for a named limit the package writes «Retry-After-login»,
    // and no client knows such a header
    context
      .switchToHttp()
      .getResponse<Response>()
      .header('Retry-After', String(timeToBlockExpire));
    throw new HttpException(
      `Too many requests, try again in ${timeToBlockExpire} s`,
      HttpStatus.TOO_MANY_REQUESTS,
      { errorCode: 'TOO_MANY_REQUESTS' },
    );
  }
}
