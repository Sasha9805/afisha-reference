import type { Job } from 'bullmq';
import { NotificationsProcessor } from './notifications.processor.js';
import type { LetterJob } from './notifications.queue.js';
import type { NotificationsService } from './notifications.service.js';

// The worker as an ordinary class: no Redis, no waiting for the next try
describe('NotificationsProcessor', () => {
  const service = { registrationCreated: vi.fn(), eventReminder: vi.fn() };
  const processor = new NotificationsProcessor(
    service as unknown as NotificationsService,
  );
  const run = (name: string) =>
    processor.process({ name, data: { registrationId: 5 } } as Job<LetterJob>);

  beforeEach(() => vi.resetAllMocks());

  it('gives each job to its method', async () => {
    await run('registration-created');
    await run('event-reminder');
    expect(service.registrationCreated).toHaveBeenCalledExactlyOnceWith(5);
    expect(service.eventReminder).toHaveBeenCalledExactlyOnceWith(5);
  });

  it('fails on a job it does not know, and does not swallow it', async () => {
    await expect(run('happy-birthday')).rejects.toThrow('Unknown job');
  });
});
