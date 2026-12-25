import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Registration } from '../registrations/entities/registration.entity.js';
import { Mailer } from './mailer.js';
import { reminderKey } from './notifications.queue.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly mailer: Mailer,
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
  ) {}

  async registrationCreated(registrationId: number): Promise<void> {
    const registration = await this.find(registrationId);
    if (!registration) return; // cancelled or deleted in the meantime

    const { id, user, event } = registration;
    await this.mailer.send({
      key: `registration-created-${id}`,
      to: user.email,
      subject: `You are on the list: ${event.title}`,
      text: `Hello, ${user.name}! We wait for you on ${event.startsAt.toUTCString()}.`,
    });
  }

  async eventReminder(registrationId: number): Promise<void> {
    const registration = await this.find(registrationId);
    // the job could wait: is there still something to remind of?
    if (registration?.event.status !== 'published') return;

    const { user, event } = registration;
    await this.mailer.send({
      key: reminderKey(registration),
      to: user.email,
      subject: `Soon: ${event.title}`,
      text: `Hello, ${user.name}! It starts on ${event.startsAt.toUTCString()}.`,
    });
  }

  private async find(id: number): Promise<Registration | null> {
    const registration = await this.registrations.findOne({
      where: { id },
      relations: { user: true, event: true },
    });
    // TypeORM does not load a deleted event: `event` is null, whatever the type
    return registration?.event ? registration : null;
  }
}
