import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { type LetterJob, NOTIFICATIONS_QUEUE } from './notifications.queue.js';
import { NotificationsService } from './notifications.service.js';

// takes jobs from Redis, five letters at a time.
// An error thrown from process() means «try again later»
@Processor(NOTIFICATIONS_QUEUE, { concurrency: 5 })
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly notifications: NotificationsService) {
    super();
  }

  async process({ name, data }: Job<LetterJob>): Promise<void> {
    switch (name) {
      case 'registration-created':
        return this.notifications.registrationCreated(data.registrationId);
      case 'event-reminder':
        return this.notifications.eventReminder(data.registrationId);
      default:
        throw new Error(`Unknown job: ${name}`);
    }
  }

  @OnWorkerEvent('completed')
  onCompleted({ name, id }: Job) {
    this.logger.log(`Job ${name} ${id} is done`);
  }

  @OnWorkerEvent('failed')
  onFailed({ name, id, attemptsMade, opts }: Job, error: Error) {
    const attempt = `attempt ${attemptsMade} of ${opts.attempts}`;
    this.logger.warn(`Job ${name} ${id}, ${attempt}: ${error.message}`);
  }
}
