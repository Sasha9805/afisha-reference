import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ErrorBody } from '../common/error-body.response.js';

// @ApiErrors({ 404: ['EVENT_NOT_FOUND'] }): the errors of this route.
// 400, 401 and 429 are added to all routes in openapi.ts
export const ApiErrors = (errors: Record<number, string[]>) =>
  applyDecorators(
    ...Object.entries(errors).map(([status, codes]) =>
      ApiResponse({
        status: Number(status),
        type: ErrorBody,
        description: codes.join(', '),
      }),
    ),
  );
