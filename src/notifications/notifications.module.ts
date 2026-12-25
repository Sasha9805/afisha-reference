import { BullModule, BullRegistrar } from '@nestjs/bullmq';
import { Inject, Module, type OnApplicationBootstrap } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import {
  type ClientProxy,
  ClientsModule,
  Transport,
} from '@nestjs/microservices';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module.js';
import { notifierConfig } from '../config/notifier.config.js';
import { Registration } from '../registrations/entities/registration.entity.js';
import { createMailer } from './create-mailer.js';
import { Mailer } from './mailer.js';
import {
  ConfigurableModuleClass,
  NOTIFICATIONS_OPTIONS,
  NOTIFIER,
} from './notifications.module-definition.js';
import type { NotificationsOptions } from './notifications.options.js';
import { NotificationsListener } from './notifications.listener.js';
import { NotificationsProcessor } from './notifications.processor.js';
import { JOB_OPTIONS, NOTIFICATIONS_QUEUE } from './notifications.queue.js';
import { NotificationsService } from './notifications.service.js';
import { OrganizerPushListener } from './organizer-push.listener.js';
import { RemindersTask } from './reminders.task.js';
import { RemoteMailer } from './remote-mailer.js';

@Module({
  imports: [
    CommonModule,
    TypeOrmModule.forFeature([Registration]),
    BullModule.registerQueue({
      name: NOTIFICATIONS_QUEUE,
      defaultJobOptions: JOB_OPTIONS,
    }),
    // connects at the first message, not at the start
    ClientsModule.registerAsync([
      {
        name: NOTIFIER,
        inject: [notifierConfig.KEY],
        useFactory: (options: ConfigType<typeof notifierConfig>) => ({
          transport: Transport.TCP,
          options,
        }),
      },
    ]),
  ],
  providers: [
    NotificationsService,
    NotificationsListener,
    NotificationsProcessor,
    OrganizerPushListener,
    RemindersTask,
    {
      provide: Mailer,
      inject: [NOTIFICATIONS_OPTIONS, NOTIFIER],
      useFactory: (options: NotificationsOptions, notifier: ClientProxy) =>
        options.remote ? new RemoteMailer(notifier) : createMailer(options),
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
