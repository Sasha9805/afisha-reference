import { Logger } from '@nestjs/common';
import { type Letter, Mailer } from './mailer.js';

// sends nothing, only tells about it
export class LogMailer extends Mailer {
  private readonly logger = new Logger(LogMailer.name);

  async send({ to, subject }: Letter): Promise<void> {
    this.logger.log(`Letter to ${to}: ${subject}`);
  }
}
