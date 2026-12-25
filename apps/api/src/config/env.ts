import type { Type as Class } from '@nestjs/common';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';
import { NOTIFIER_TRANSPORTS } from '../notifier/notifier.transport.js';

// they are in git, in .env.example: everybody knows them
const EXAMPLE_VALUES = ['afisha-local', 'local-only-change-me'];

// an error message must never show the value of these
const SECRETS = ['DB_PASSWORD', 'JWT_SECRET'];

const LOG_LEVELS = ['debug', 'log', 'warn', 'error'] as const;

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

  // the commit this code was built from. The Dockerfile writes it, not a person,
  // so it is not in .env.example
  @IsString()
  @IsNotEmpty()
  GIT_SHA: string = 'local';

  // after SIGTERM: how long to answer «not ready» before the port is closed
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(5000)
  SHUTDOWN_DELAY_MS: number = 0;

  // how many proxies stand before us; 0: people come directly
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(5)
  TRUST_PROXY: number = 0;

  // web pages that may call the API, with commas; a mobile app is not a page
  @IsString()
  CORS_ORIGINS: string = '';

  @IsIn(LOG_LEVELS)
  LOG_LEVEL: (typeof LOG_LEVELS)[number] = 'log';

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

  // talk to the database through TLS and check who answers. RDS accepts nothing else
  @IsIn(['true', 'false'])
  DB_SSL: 'true' | 'false' = 'false';

  // a file with the certificates of those whom we trust (PEM); empty: the list inside Node
  @IsString()
  DB_SSL_CA: string = '';

  // signs the access tokens; HS256 wants at least 32 bytes
  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  // seconds
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3600)
  ACCESS_TOKEN_TTL: number = 900;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  REFRESH_TOKEN_TTL_DAYS: number = 30;

  @IsString()
  REDIS_HOST: string = '127.0.0.1';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  REDIS_PORT: number = 6379;

  // talk to Redis through TLS. The other side must do the same: a mismatch is not
  // an error, it is silence
  @IsIn(['true', 'false'])
  REDIS_TLS: 'true' | 'false' = 'false';

  // Redis has 16 numbered databases; the tests take another one
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(15)
  REDIS_DB: number = 0;

  // a folder for files from users
  @IsString()
  @IsNotEmpty()
  UPLOADS_DIR: string = 'var/uploads';

  // a bucket of S3 for the covers; empty: they lie in UPLOADS_DIR
  @IsString()
  COVERS_BUCKET: string = '';

  // who gives the covers of the bucket to people: https://name, no slash at the end
  @ValidateIf((env: Env) => env.COVERS_BUCKET !== '')
  @Matches(/^https?:\/\/[^/]+$/)
  COVERS_URL: string = '';

  // the pages /docs and /openapi.json
  @IsIn(['true', 'false'])
  DOCS_ENABLED: 'true' | 'false' = 'false';

  // tasks by time; the tests call them by hand
  @IsIn(['true', 'false'])
  CRON_ENABLED: 'true' | 'false' = 'true';

  // does this process take jobs from the queue?
  @IsIn(['true', 'false'])
  WORKER_ENABLED: 'true' | 'false' = 'true';

  // the worker touches this file while it is alive; empty: no file
  @IsString()
  HEARTBEAT_FILE: string = '';

  // true: letters are sent by the application «notifier», not by this one
  @IsIn(['true', 'false'])
  NOTIFIER_ENABLED: 'true' | 'false' = 'false';

  @IsIn(NOTIFIER_TRANSPORTS)
  NOTIFIER_TRANSPORT: (typeof NOTIFIER_TRANSPORTS)[number] = 'tcp';

  @IsString()
  @IsNotEmpty()
  NOTIFIER_HOST: string = '127.0.0.1';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  NOTIFIER_PORT: number = 3001;

  @IsString()
  @IsNotEmpty()
  MAIL_FROM: string = 'Afisha <no-reply@example.com>';

  // real letters through Amazon SES; it wins over MAIL_OUTBOX
  @IsIn(['true', 'false'])
  MAIL_SES: 'true' | 'false' = 'false';

  // a folder for letters; empty: letters go to the log
  @IsString()
  MAIL_OUTBOX: string = '';

  // pretend that the mail server is slow
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60_000)
  MAIL_DELAY_MS: number = 0;
}

// the notifier has its own, shorter list: validateEnv(process.env, NotifierEnv)
export function validateEnv<T extends object = Env>(
  raw: Record<string, unknown>,
  type = Env as Class<object> as Class<T>,
): T {
  const env = plainToInstance(type, raw);
  const errors = validateSync(env);

  const forbidden = env instanceof Env ? forbiddenInProduction(env) : [];
  if (errors.length > 0 || forbidden.length > 0) {
    const lines = errors.map(({ property, value, constraints = {} }) => {
      const reasons = Object.values(constraints).join('; ');
      const shown = SECRETS.includes(property) ? '' : `=${String(value)}`;
      return `  ${property}${shown} - ${reasons}`;
    });
    throw new Error(
      `Wrong environment variables:\n${[...lines, ...forbidden].join('\n')}`,
    );
  }
  return env;
}

// What is convenient on the computer of a developer and dangerous for people
function forbiddenInProduction(env: Env): string[] {
  if (env.NODE_ENV !== 'production') return [];
  const lines: string[] = [];
  for (const name of ['DB_PASSWORD', 'JWT_SECRET'] as const) {
    if (EXAMPLE_VALUES.some((value) => env[name]?.includes(value))) {
      lines.push(`  ${name} - is the value from .env.example`);
    }
  }
  if (env.DB_LOG_SQL === 'true') {
    lines.push('  DB_LOG_SQL=true - would write private data to the log');
  }
  return lines;
}
