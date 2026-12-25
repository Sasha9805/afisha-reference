import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class NotEmptyBodyPipe<T extends object> implements PipeTransform<T, T> {
  transform(value: T): T {
    const hasValue = Object.values(value).some((item) => item !== undefined);
    if (!hasValue) {
      throw new BadRequestException('send at least one field to change');
    }
    return value;
  }
}
