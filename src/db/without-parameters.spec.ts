import { inspect } from 'node:util';
import { QueryFailedError } from 'typeorm';
import { withoutParameters } from './without-parameters.js';

describe('withoutParameters', () => {
  it('keeps the query and the code, drops the values', () => {
    const driverError = Object.assign(new Error('bad text'), {
      code: '22021',
      detail: 'Key (email)=(ann@example.com)',
    });
    const query = 'INSERT INTO "users"("email") VALUES ($1)';
    const error = new QueryFailedError(query, ['ann@example.com'], driverError);

    const text = inspect(withoutParameters(error), { depth: 10 });
    expect(text).toContain('$1');
    expect(text).toContain('22021');
    expect(text).not.toContain('ann@example.com');
  });

  it('does not touch other errors', () => {
    const error = new Error('x');
    expect(withoutParameters(error)).toBe(error);
  });
});
