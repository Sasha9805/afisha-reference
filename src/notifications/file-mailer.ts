import { access, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { type Letter, Mailer } from './mailer.js';

// A toy mail server: one letter is one file in the folder `outbox`.
// No folder - the «server» is down; `delayMs` - how slowly it answers
export class FileMailer extends Mailer implements OnApplicationBootstrap {
  private readonly logger = new Logger(FileMailer.name);

  constructor(
    private readonly from: string,
    private readonly outbox: string,
    private readonly delayMs = 0,
  ) {
    super();
  }

  // Nest calls it once, when all modules are ready and before the port opens.
  // Only a warning: without letters the app is still useful
  async onApplicationBootstrap(): Promise<void> {
    try {
      await access(this.outbox);
    } catch {
      this.logger.warn(`The mail server is down: no folder ${this.outbox}`);
    }
  }

  async send({ key, to, subject, text }: Letter): Promise<void> {
    const file = join(this.outbox, `${key}.txt`);
    const content = `From: ${this.from}\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`;
    try {
      await writeFile(file, content, { flag: 'wx' }); // fails if the file exists
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      this.logger.warn(`Letter ${key} was sent before, skipped`);
      return;
    }
    await sleep(this.delayMs);
  }
}
