import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Registration } from '../registrations/entities/registration.entity.js';
import { Mailer } from './mailer.js';
import { NotificationsService } from './notifications.service.js';

describe('NotificationsService', () => {
  // two doors of the service: what comes in from the database,
  // what goes out to the mail server
  const registrations = { findOne: vi.fn() };
  const mailer = { send: vi.fn() };
  let service: NotificationsService;

  const registration = {
    id: 5,
    user: { name: 'Vera', email: 'vera@example.com' },
    event: {
      title: 'RN meetup',
      status: 'published',
      startsAt: new Date('2027-02-01T18:00:00Z'),
    },
  };

  beforeEach(async () => {
    vi.resetAllMocks(); // forget the calls and the answers of the last test
    registrations.findOne.mockResolvedValue(registration);

    const module = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: Mailer, useValue: mailer },
        { provide: getRepositoryToken(Registration), useValue: registrations },
      ],
    }).compile();
    service = module.get(NotificationsService);
  });

  it('writes to the guest about the event', async () => {
    await service.registrationCreated(5);
    expect(mailer.send).toHaveBeenCalledExactlyOnceWith({
      key: 'registration-created-5',
      to: 'vera@example.com',
      subject: 'You are on the list: RN meetup',
      text: 'Hello, Vera! We wait for you on Mon, 01 Feb 2027 18:00:00 GMT.',
    });
  });

  it.each([
    ['is cancelled', null],
    ['has a deleted event', { ...registration, event: null }],
  ])('sends nothing if the registration %s', async (_, found) => {
    registrations.findOne.mockResolvedValue(found);
    await service.registrationCreated(5);
    expect(mailer.send).not.toHaveBeenCalled();
  });

  it('does not remind of a cancelled event', async () => {
    const event = { ...registration.event, status: 'cancelled' };
    registrations.findOne.mockResolvedValue({ ...registration, event });
    await service.eventReminder(5);
    expect(mailer.send).not.toHaveBeenCalled();
  });

  // the queue repeats a job only if it sees the error
  it('does not hide an error of the mail server', async () => {
    mailer.send.mockRejectedValue(new Error('the mail server is down'));
    await expect(service.registrationCreated(5)).rejects.toThrow('is down');
  });
});
