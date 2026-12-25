import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { map, Observable } from 'rxjs';

export interface ListBody<T> {
  items: T[];
  count: number;
}

@Injectable()
export class ListInterceptor<T> implements NestInterceptor<T[], ListBody<T>> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T[]>,
  ): Observable<ListBody<T>> {
    return next.handle().pipe(map((items) => ({ items, count: items.length })));
  }
}
