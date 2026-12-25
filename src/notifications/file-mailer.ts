import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { type Letter, Mailer } from './mailer.js';

// A toy mail server: one letter is one file in the folder `outbox`.
// No folder - the «server» is down; `delayMs` - how slowly it answers
export class FileMailer extends Mailer {
  constructor(
    private readonly from: string,
    private readonly outbox: string,
    private readonly delayMs = 0,
  ) {
    super();
  }

  async send({ to, subject, text }: Letter): Promise<void> {
    const file = join(this.outbox, `${randomUUID()}.txt`);
    await writeFile(
      file,
      `From: ${this.from}\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`,
    );
    await sleep(this.delayMs);
  }
}
