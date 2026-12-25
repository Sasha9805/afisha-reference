import {
  BadRequestException,
  Injectable,
  Logger,
  PipeTransform,
} from '@nestjs/common';

@Injectable()
export class TracePipe implements PipeTransform<string, number> {
  private readonly logger = new Logger('4 pipe');

  transform(value: string): number {
    this.logger.log(`got "${value}"`);
    const id = Number(value);
    if (Number.isNaN(id)) throw new BadRequestException('id must be a number');
    return id;
  }
}
