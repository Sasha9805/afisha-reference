import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

// No database and no JWT_SECRET: this service must not even know them
export class NotifierEnv {
  @IsIn(['text', 'json'])
  LOG_FORMAT: 'text' | 'json' = 'text';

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

  @IsString()
  MAIL_OUTBOX: string = '';

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60_000)
  MAIL_DELAY_MS: number = 0;
}
