import { IsInt, Max, Min } from 'class-validator';

export class WatchSeatsDto {
  @IsInt()
  @Min(1)
  @Max(2 ** 31 - 1)
  eventId: number;
}
