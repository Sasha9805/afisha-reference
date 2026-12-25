import { FileMailer } from './file-mailer.js';
import { LogMailer } from './log-mailer.js';
import type { Mailer } from './mailer.js';
import type { NotificationsOptions } from './notifications.options.js';
import { SesMailer } from './ses-mailer.js';

export function createMailer({
  from,
  ses,
  outbox,
  delayMs,
}: Pick<NotificationsOptions, 'from' | 'ses' | 'outbox' | 'delayMs'>): Mailer {
  if (ses) return new SesMailer(from);
  return outbox ? new FileMailer(from, outbox, delayMs) : new LogMailer();
}
