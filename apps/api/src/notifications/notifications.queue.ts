import type { JobsOptions } from 'bullmq';
import type { Registration } from '../registrations/entities/registration.entity.js';

export const NOTIFICATIONS_QUEUE = 'notifications';

// what lies in Redis: ids only, no names and e-mails
export interface LetterJob {
  registrationId: number;
}

// one reminder for one registration and one date: if the event is moved,
// a new reminder goes. No «:» in it, BullMQ does not allow that
export function reminderKey({ id, event }: Registration): string {
  return `event-reminder-${id}-${event.startsAt.getTime()}`;
}

export const JOB_OPTIONS: JobsOptions = {
  // pauses of 1, 2, 4, 8 … seconds: ten tries take about 8 minutes
  attempts: 10,
  backoff: { type: 'exponential', delay: 1000 },
  // without these two lines finished jobs stay in Redis forever.
  // Longer than a day: a finished reminder must still be known by its id
  removeOnComplete: { age: 3 * 24 * 60 * 60 }, // seconds
  removeOnFail: { age: 14 * 24 * 60 * 60 },
};
