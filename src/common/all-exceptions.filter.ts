import { ArgumentsHost, Catch, Logger } from '@nestjs/common';
import type { ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { withoutParameters } from '../db/without-parameters.js';
import { describeError } from './describe-error.js';
import type { ErrorBody } from './error-body.response.js';
import { getRequestId } from './request-context.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const http = host.switchToHttp();
    const info = describeError(exception);

    if (info.statusCode >= 500) {
      this.logger.error(withoutParameters(exception));
    }

    const body: ErrorBody = {
      ...info,
      path: httpAdapter.getRequestUrl(http.getRequest()),
      timestamp: new Date().toISOString(),
      requestId: getRequestId(),
    };
    httpAdapter.reply(http.getResponse(), body, info.statusCode);
  }
}
