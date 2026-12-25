import { Controller, Logger } from '@nestjs/common';
import {
  EventPattern,
  MessagePattern,
  Payload,
  RpcException,
} from '@nestjs/microservices';
import { Mailer } from '../notifications/mailer.js';
import {
  type NotifierError,
  SEND_LETTER,
  SendLetter,
  SOMEBODY_SIGNED_UP,
  type SomebodySignedUp,
} from './notifier.contract.js';

// a pattern stands where a route stood
@Controller()
export class NotifierController {
  private readonly logger = new Logger(NotifierController.name);

  constructor(private readonly mailer: Mailer) {}

  @MessagePattern(SEND_LETTER)
  async sendLetter(@Payload() letter: SendLetter): Promise<void> {
    try {
      await this.mailer.send(letter);
    } catch (error) {
      this.logger.error(error);
      const answer: NotifierError = {
        errorCode: 'MAIL_SERVER_DOWN',
        message: 'The mail server does not answer',
      };
      throw new RpcException(answer);
    }
  }

  @EventPattern(SOMEBODY_SIGNED_UP)
  pushToOrganizer(@Payload() { eventId }: SomebodySignedUp): void {
    // there is no push service in the course
    this.logger.log(`Push to the organizer: one more guest of ${eventId}`);
  }
}
