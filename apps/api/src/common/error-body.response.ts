import { ApiProperty } from '@nestjs/swagger';

// a class, not an interface: an interface does not exist at run time,
// and the document could not see it
export class ErrorBody {
  statusCode: number;
  errorCode: string;
  message: string;

  // only for VALIDATION_FAILED: the field and what is wrong with it
  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' } },
    example: { capacity: ['capacity must not be less than 1'] },
  })
  details?: Record<string, string[]>;

  path: string;
  timestamp: string;
  requestId?: string;
}
