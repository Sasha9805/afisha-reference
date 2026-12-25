import { QueryFailedError } from 'typeorm';

// The name of the constraint, if PostgreSQL refused a query because of one.
// Codes of class 23: 23505 unique, 23503 and 23001 foreign key, 23514 check
export function violatedConstraint(error: unknown): string | undefined {
  if (!(error instanceof QueryFailedError)) return undefined;
  const { code, constraint } = error.driverError as {
    code?: string;
    constraint?: string;
  };
  return code?.startsWith('23') ? constraint : undefined;
}
