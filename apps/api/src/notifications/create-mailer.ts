import { FileMailer } from './file-mailer.js';
import { LogMailer } from './log-mailer.js';
import type { Mailer } from './mailer.js';
import type { NotificationsOptions } from './notifications.options.js';

export function createMailer({
  from,
  outbox,
  delayMs,
}: Pick<NotificationsOptions, 'from' | 'outbox' | 'delayMs'>): Mailer {
  return outbox ? new FileMailer(from, outbox, delayMs) : new LogMailer();
}
