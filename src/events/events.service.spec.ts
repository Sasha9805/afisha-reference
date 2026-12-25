import { Test, TestingModule } from '@nestjs/testing';
import { Clock } from '../common/clock.js';
import { EVENTS_LIMITS } from './events.constants.js';
import { EventsService } from './events.service.js';

describe('EventsService', () => {
  let service: EventsService;
  const now = new Date('2027-01-01T10:00:00Z');

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: Clock, useValue: { now: () => now } },
        { provide: EVENTS_LIMITS, useValue: { maxCapacity: 100 } },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  it('takes the time from the clock and cuts the capacity to the limit', () => {
    const event = service.create({
      title: 'RN meetup',
      description: 'Talks and pizza',
      startsAt: new Date('2027-02-01T18:00:00Z'),
      capacity: 5000,
    });

    expect(event.createdAt).toBe(now);
    expect(event.capacity).toBe(100);
  });
});
