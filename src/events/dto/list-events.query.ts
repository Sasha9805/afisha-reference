import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { EVENT_STATUSES, type EventStatus } from '../entities/event.entity.js';

// "-" in front means «from the largest»
export const EVENT_SORTS = [
  'startsAt',
  '-startsAt',
  'createdAt',
  '-createdAt',
  'title',
  '-title',
] as const;
export type EventSort = (typeof EVENT_SORTS)[number];

export class ListEventsQuery {
  @IsOptional()
  @IsIn(EVENT_STATUSES)
  status?: EventStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organizerId?: number;

  // a part of the title or of the description
  @IsOptional()
  @IsString()
  @Length(2, 100)
  q?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  // «optional» for the client: a field with a value looks required to the plugin
  @ApiPropertyOptional()
  @IsIn(EVENT_SORTS)
  sort: EventSort = 'startsAt';

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page: number = 1;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;
}
