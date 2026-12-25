import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// the largest value of the PostgreSQL type `integer`
const MAX_ID = 2 ** 31 - 1;

@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^\d+$/.test(value) ? Number(value) : NaN;
    if (id >= 1 && id <= MAX_ID) return id;
    throw new BadRequestException(`id must be from 1 to ${MAX_ID}`);
  }
}
