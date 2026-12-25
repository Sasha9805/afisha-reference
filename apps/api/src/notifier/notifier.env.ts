import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { NOTIFIER_TRANSPORTS } from './notifier.transport.js';

// No database and no JWT_SECRET: this service must not even know them
export class NotifierEnv {
  @IsIn(['text', 'json'])
  LOG_FORMAT: 'text' | 'json' = 'text';

  @IsIn(NOTIFIER_TRANSPORTS)
  NOTIFIER_TRANSPORT: (typeof NOTIFIER_TRANSPORTS)[number] = 'tcp';

  // for `tcp`
  @IsString()
  @IsNotEmpty()
  NOTIFIER_HOST: string = '127.0.0.1';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  NOTIFIER_PORT: number = 3001;

  // for `redis`
  @IsString()
  @IsNotEmpty()
  REDIS_HOST: string = '127.0.0.1';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  REDIS_PORT: number = 6379;

  @IsIn(['true', 'false'])
  REDIS_TLS: 'true' | 'false' = 'false';

  @IsString()
  @IsNotEmpty()
  MAIL_FROM: string = 'Afisha <no-reply@example.com>';

  @IsString()
  MAIL_OUTBOX: string = '';

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60_000)
  MAIL_DELAY_MS: number = 0;
}
