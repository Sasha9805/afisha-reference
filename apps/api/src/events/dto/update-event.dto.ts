import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateEventDto } from './create-event.dto.js';

export class UpdateEventDto extends PartialType(
  OmitType(CreateEventDto, ['startsAt'] as const),
  { skipNullProperties: false },
) {}
