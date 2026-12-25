import { Transform } from 'class-transformer';

// « Ann@Example.com » and «ann@example.com» are one person
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
