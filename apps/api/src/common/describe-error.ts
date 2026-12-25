import { HttpException, HttpStatus } from '@nestjs/common';
import type { ErrorBody } from './error-body.response.js';

export type ErrorInfo = Pick<
  ErrorBody,
  'statusCode' | 'errorCode' | 'message' | 'details'
>;

// what a client may know about an error; the same for HTTP and WebSocket
export function describeError(exception: unknown): ErrorInfo {
  if (!(exception instanceof HttpException)) {
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    };
  }

  const statusCode = exception.getStatus();
  const details = validationDetails(exception);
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
function validationDetails(exception: HttpException) {
  const response = exception.getResponse();
  if (typeof response !== 'object' || !('message' in response)) return;
  const { message } = response;
  if (typeof message !== 'object' || message === null) return;
  return message as Record<string, string[]>;
}
