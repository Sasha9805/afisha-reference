import type { JobsOptions } from 'bullmq';

export const NOTIFICATIONS_QUEUE = 'notifications';

// what lies in Redis: ids only, no names and e-mails
export interface LetterJob {
  registrationId: number;
}

export const JOB_OPTIONS: JobsOptions = {
  // pauses of 1, 2, 4, 8 … seconds: ten tries take about 8 minutes
  attempts: 10,
  backoff: { type: 'exponential', delay: 1000 },
  // without these two lines finished jobs stay in Redis forever
  removeOnComplete: { age: 3 * 24 * 60 * 60 }, // seconds
  removeOnFail: { age: 14 * 24 * 60 * 60 },
};
