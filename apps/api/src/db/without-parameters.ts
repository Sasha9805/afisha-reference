import { QueryFailedError } from 'typeorm';

// An error of TypeORM carries the parameters of the query: e-mails, hashes of
// passwords. For the log the text of the query with $1, $2 is enough
export function withoutParameters(error: unknown): unknown {
  if (!(error instanceof QueryFailedError)) return error;
  const { code, constraint } = error.driverError as {
    code?: string;
    constraint?: string;
  };
  const safe = new Error(error.message);
  safe.stack = error.stack;
  return Object.assign(safe, { query: error.query, code, constraint });
}
