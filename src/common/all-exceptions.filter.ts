import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { withoutParameters } from '../db/without-parameters.js';
import type { ErrorBody } from './error-body.js';
import { getRequestId } from './request-context.js';

type ErrorInfo = Pick<
  ErrorBody,
  'statusCode' | 'errorCode' | 'message' | 'details'
>;

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost;
    const http = host.switchToHttp();
    const info = this.describe(exception);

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

  private describe(exception: unknown): ErrorInfo {
    if (!(exception instanceof HttpException)) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        errorCode: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      };
    }

    const statusCode = exception.getStatus();
    const details = this.validationDetails(exception);
    if (details) {
      return {
        statusCode,
        errorCode: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details,
      };
    }

    return {
      statusCode,
      errorCode: exception.errorCode ?? HttpStatus[statusCode] ?? 'HTTP_ERROR',
      message: exception.message,
    };
  }

  // ValidationPipe with errorFormat 'grouped' puts an object into `message`
  private validationDetails(exception: HttpException) {
    const response = exception.getResponse();
    if (typeof response !== 'object' || !('message' in response)) return;
    const { message } = response;
    if (typeof message !== 'object' || message === null) return;
    return message as Record<string, string[]>;
  }
}
