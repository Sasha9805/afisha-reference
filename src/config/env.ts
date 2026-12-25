import { plainToInstance, Type } from 'class-transformer';
import { IsIn, IsInt, IsString, Max, Min, validateSync } from 'class-validator';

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
