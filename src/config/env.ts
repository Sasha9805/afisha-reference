import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

export class Env {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: 'development' | 'test' | 'production' = 'development';

  @IsString()
  HOST: string = '127.0.0.1';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsIn(['text', 'json'])
  LOG_FORMAT: 'text' | 'json' = 'text';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  EVENTS_MAX_CAPACITY: number = 500;

  @IsString()
  DB_HOST: string = '127.0.0.1';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT: number = 5432;

  // no defaults: without them the app must not start
  @IsString()
  @IsNotEmpty()
  DB_USER: string;

  @IsString()
  @IsNotEmpty()
  DB_PASSWORD: string;

  @IsString()
  @IsNotEmpty()
  DB_NAME: string;

  // a string, not a boolean: Boolean('false') is true
  @IsIn(['true', 'false'])
  DB_LOG_SQL: 'true' | 'false' = 'false';
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw);
  const errors = validateSync(env);

  if (errors.length > 0) {
    const lines = errors.map(({ property, value, constraints = {} }) => {
      const reasons = Object.values(constraints).join('; ');
      return `  ${property}=${String(value)} - ${reasons}`;
    });
    throw new Error(`Wrong environment variables:\n${lines.join('\n')}`);
  }
  return env;
}
