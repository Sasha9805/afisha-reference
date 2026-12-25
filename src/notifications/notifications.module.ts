import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Registration } from '../registrations/entities/registration.entity.js';
import { FileMailer } from './file-mailer.js';
import { LogMailer } from './log-mailer.js';
import { Mailer } from './mailer.js';
import {
  ConfigurableModuleClass,
  NOTIFICATIONS_OPTIONS,
} from './notifications.module-definition.js';
import type { NotificationsOptions } from './notifications.options.js';
import { NotificationsListener } from './notifications.listener.js';
import { NotificationsService } from './notifications.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Registration])],
  providers: [
    NotificationsService,
    NotificationsListener,
    {
      provide: Mailer,
      inject: [NOTIFICATIONS_OPTIONS],
      useFactory: ({ from, outbox, delayMs }: NotificationsOptions) =>
        outbox ? new FileMailer(from, outbox, delayMs) : new LogMailer(),
    },
  ],
})
export class NotificationsModule extends ConfigurableModuleClass {}
