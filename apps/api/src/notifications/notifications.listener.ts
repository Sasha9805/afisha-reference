import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { Queue } from 'bullmq';
import { RegistrationCreated } from '../registrations/registration.events.js';
import { type LetterJob, NOTIFICATIONS_QUEUE } from './notifications.queue.js';

// an event of this process becomes a job in Redis
@Injectable()
export class NotificationsListener {
  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly queue: Queue<LetterJob>,
  ) {}

  @OnEvent(RegistrationCreated.event)
  async onRegistrationCreated({ registrationId }: RegistrationCreated) {
    await this.queue.add('registration-created', { registrationId });
  }
}
