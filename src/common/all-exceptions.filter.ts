import { ArgumentsHost, Catch, Logger } from '@nestjs/common';
import type { ExceptionFilter } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { GqlContextType } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { withoutParameters } from '../db/without-parameters.js';
import { describeError, type ErrorInfo } from './describe-error.js';
import type { ErrorBody } from './error-body.response.js';
import { getRequestId } from './request-context.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void | GraphQLError {
    const info = describeError(exception);
    if (info.statusCode >= 500) {
      this.logger.error(withoutParameters(exception));
    }

    if (host.getType<GqlContextType>() === 'graphql') return forGraphQL(info);

    const { httpAdapter } = this.adapterHost;
    const http = host.switchToHttp();
    const body: ErrorBody = {
      ...info,
      path: httpAdapter.getRequestUrl(http.getRequest()),
      timestamp: new Date().toISOString(),
      requestId: getRequestId(),
    };
    httpAdapter.reply(http.getResponse(), body, info.statusCode);
  }
}

// Several fields of one query can fail, and the others succeed: there is no
// «response» to write to. The error is returned, Apollo puts it into `errors`
function forGraphQL({ message, errorCode, ...rest }: ErrorInfo): GraphQLError {
  return new GraphQLError(message, {
    extensions: { code: errorCode, ...rest, requestId: getRequestId() },
  });
}
