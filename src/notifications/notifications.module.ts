import { BullModule, BullRegistrar } from '@nestjs/bullmq';
import { Inject, Module, type OnApplicationBootstrap } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module.js';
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
import { NotificationsProcessor } from './notifications.processor.js';
import { JOB_OPTIONS, NOTIFICATIONS_QUEUE } from './notifications.queue.js';
import { NotificationsService } from './notifications.service.js';
import { RemindersTask } from './reminders.task.js';

@Module({
  imports: [
    CommonModule,
    TypeOrmModule.forFeature([Registration]),
    BullModule.registerQueue({
      name: NOTIFICATIONS_QUEUE,
      defaultJobOptions: JOB_OPTIONS,
    }),
  ],
  providers: [
    NotificationsService,
    NotificationsListener,
    NotificationsProcessor,
    RemindersTask,
    {
      provide: Mailer,
      inject: [NOTIFICATIONS_OPTIONS],
      useFactory: ({ from, outbox, delayMs }: NotificationsOptions) =>
        outbox ? new FileMailer(from, outbox, delayMs) : new LogMailer(),
    },
  ],
})
export class NotificationsModule
  extends ConfigurableModuleClass
  implements OnApplicationBootstrap
{
  constructor(
    private readonly workers: BullRegistrar,
    @Inject(NOTIFICATIONS_OPTIONS)
    private readonly options: NotificationsOptions,
  ) {
    super();
  }

  onApplicationBootstrap(): void {
    if (this.options.worker ?? true) this.workers.register();
  }
}
