import { randomUUID } from 'node:crypto';
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';
import type { RequestWithUser } from '../auth/auth.guard.js';
import { requestContext } from './request-context.js';

const SAFE_ID = /^[\w-]{1,64}$/;

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: RequestWithUser, res: Response, next: NextFunction) {
    const incoming = req.get('x-request-id');
    const requestId =
      incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
    res.setHeader('X-Request-Id', requestId);

    requestContext.run({ requestId }, () => {
      const startedAt = performance.now();
      res.on('finish', () => {
        // «are you alive?» every few seconds is not news
        const quiet = req.path.startsWith('/health') && res.statusCode < 400;
        this.logger[quiet ? 'debug' : 'log'](`${req.method} ${req.path}`, {
          status: res.statusCode,
          userId: req.user?.id,
          ms: Math.round(performance.now() - startedAt),
        });
      });
      next();
    });
  }
}
