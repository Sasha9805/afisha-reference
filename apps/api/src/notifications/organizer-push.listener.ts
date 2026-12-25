import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ClientProxy } from '@nestjs/microservices';
import {
  SOMEBODY_SIGNED_UP,
  type SomebodySignedUp,
} from '../notifier/notifier.contract.js';
import { RegistrationCreated } from '../registrations/registration.events.js';
import {
  NOTIFICATIONS_OPTIONS,
  NOTIFIER,
} from './notifications.module-definition.js';
import type { NotificationsOptions } from './notifications.options.js';

// Not important: if a push is lost, nobody is hurt. So no queue here
@Injectable()
export class OrganizerPushListener {
  private readonly logger = new Logger(OrganizerPushListener.name);

  constructor(
    @Inject(NOTIFIER) private readonly notifier: ClientProxy,
    @Inject(NOTIFICATIONS_OPTIONS)
    private readonly options: NotificationsOptions,
  ) {}

  @OnEvent(RegistrationCreated.event)
  onRegistrationCreated({ eventId, userId }: RegistrationCreated): void {
    if (!this.options.remote) return;
    const event: SomebodySignedUp = { eventId, userId };
    this.notifier.emit(SOMEBODY_SIGNED_UP, event).subscribe({
      error: (error: Error) => this.logger.warn(`No push: ${error.message}`),
    });
  }
}
