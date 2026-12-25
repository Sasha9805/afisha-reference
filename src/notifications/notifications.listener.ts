import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { RegistrationCreated } from '../registrations/registration.events.js';
import { NotificationsService } from './notifications.service.js';

@Injectable()
export class NotificationsListener {
  constructor(private readonly notifications: NotificationsService) {}

  @OnEvent(RegistrationCreated.event)
  async onRegistrationCreated({ registrationId }: RegistrationCreated) {
    await this.notifications.registrationCreated(registrationId);
  }
}
