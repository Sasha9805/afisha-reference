import { randomUUID } from 'node:crypto';
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { requestContext } from './request-context.js';

const SAFE_ID = /^[\w-]{1,64}$/;

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const incoming = req.get('x-request-id');
    const requestId =
      incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
    res.setHeader('X-Request-Id', requestId);

    requestContext.run({ requestId }, () => {
      const startedAt = performance.now();
      res.on('finish', () => {
        this.logger.log(`${req.method} ${req.originalUrl}`, {
          status: res.statusCode,
          ms: Math.round(performance.now() - startedAt),
        });
      });
      next();
    });
  }
}
