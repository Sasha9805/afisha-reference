import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import type { Queue } from 'bullmq';
import { Repository } from 'typeorm';
import { Clock } from '../common/clock.js';
import { Registration } from '../registrations/entities/registration.entity.js';
import {
  type LetterJob,
  NOTIFICATIONS_QUEUE,
  reminderKey,
} from './notifications.queue.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RemindersTask {
  private readonly logger = new Logger(RemindersTask.name);

  constructor(
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly queue: Queue<LetterJob>,
    private readonly clock: Clock,
  ) {}

  // Every run takes all events of the next 24 hours, not only new ones: a
  // missed run is repaired by the next. The repeated jobs have the same id,
  // and BullMQ ignores them
  @Cron(CronExpression.EVERY_10_MINUTES, { waitForCompletion: true })
  async remind(): Promise<void> {
    const registrations = await this.findForTomorrow();
    await this.queue.addBulk(
      registrations.map((registration) => ({
        name: 'event-reminder',
        data: { registrationId: registration.id },
        opts: { jobId: reminderKey(registration) },
      })),
    );
    this.logger.log(`Reminders for tomorrow: ${registrations.length}`);
  }

  private findForTomorrow(): Promise<Registration[]> {
    const now = this.clock.now();
    return (
      this.registrations
        .createQueryBuilder('registration')
        .innerJoinAndSelect('registration.event', 'event')
        .where("event.status = 'published'")
        .andWhere('event.startsAt > :now', { now })
        .andWhere('event.startsAt <= :tomorrow', {
          tomorrow: new Date(now.getTime() + DAY_MS),
        })
        // who signed up on the last day has just had a letter
        .andWhere("registration.createdAt < event.startsAt - interval '1 day'")
        .getMany()
    );
  }
}
