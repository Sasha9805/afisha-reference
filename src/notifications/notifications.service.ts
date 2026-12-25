import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Registration } from '../registrations/entities/registration.entity.js';
import { Mailer } from './mailer.js';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly mailer: Mailer,
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
  ) {}

  async registrationCreated(registrationId: number): Promise<void> {
    const registration = await this.registrations.findOne({
      where: { id: registrationId },
      relations: { user: true, event: true },
    });
    if (!registration) return; // cancelled in the meantime

    const { user, event } = registration;
    await this.mailer.send({
      key: `registration-created-${registration.id}`,
      to: user.email,
      subject: `You are on the list: ${event.title}`,
      text: `Hello, ${user.name}! We wait for you on ${event.startsAt.toUTCString()}.`,
    });
  }
}
