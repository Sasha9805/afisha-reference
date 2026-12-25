import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { VALIDATION } from '../common/validation.js';
import { validateEnv } from '../config/env.js';
import { createMailer } from '../notifications/create-mailer.js';
import { Mailer } from '../notifications/mailer.js';
import { NotifierController } from './notifier.controller.js';
import { NotifierEnv } from './notifier.env.js';
import { RpcErrorsFilter } from './rpc-errors.filter.js';

@Module({
  controllers: [NotifierController],
  providers: [
    {
      provide: NotifierEnv,
      useFactory: () => validateEnv(process.env, NotifierEnv),
    },
    {
      provide: Mailer,
      inject: [NotifierEnv],
      useFactory: (env: NotifierEnv) =>
        createMailer({
          from: env.MAIL_FROM,
          outbox: env.MAIL_OUTBOX,
          delayMs: env.MAIL_DELAY_MS,
        }),
    },
    { provide: APP_PIPE, useValue: new ValidationPipe(VALIDATION) },
    { provide: APP_FILTER, useClass: RpcErrorsFilter },
  ],
})
export class NotifierModule {}
