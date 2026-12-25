import type { ListBody } from './list.interceptor.js';

export interface Page<T> extends ListBody<T> {
  // how many rows match the filters on all pages
  total: number;
  page: number;
  limit: number;
}
