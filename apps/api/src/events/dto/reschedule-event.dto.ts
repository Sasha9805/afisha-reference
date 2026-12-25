import { PickType } from '@nestjs/swagger';
import { CreateEventDto } from './create-event.dto.js';

export class RescheduleEventDto extends PickType(CreateEventDto, [
  'startsAt',
] as const) {}
