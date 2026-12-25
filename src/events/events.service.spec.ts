import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Clock } from '../common/clock.js';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { Event } from './entities/event.entity.js';
import { eventsConfig } from './events.config.js';
import { EventsService } from './events.service.js';

// only what the service calls in these tests
class FakeEventsRepository {
  private readonly rows = new Map<number, Event>();

  create(values: Partial<Event>): Event {
    return Object.assign(new Event(), values);
  }

  async save(event: Event): Promise<Event> {
    event.id ??= this.rows.size + 1;
    this.rows.set(event.id, event);
    return event;
  }

  async findOne({
    where: { id },
  }: {
    where: { id: number };
  }): Promise<Event | null> {
    return this.rows.get(id) ?? null;
  }
}

describe('EventsService', () => {
  let service: EventsService;
  const organizer = Object.assign(new User(), { id: 7, name: 'Ann' });
  const now = new Date('2027-01-01T10:00:00Z');

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useClass: FakeEventsRepository },
        { provide: UsersService, useValue: { findOne: async () => organizer } },
        { provide: Clock, useValue: { now: () => now } },
        { provide: eventsConfig.KEY, useValue: { maxCapacity: 100 } },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  const dto = {
    title: 'RN meetup',
    description: 'Talks and pizza',
    startsAt: new Date('2027-02-01T18:00:00Z'),
    capacity: 30,
  };

  it('takes the time of creation from the clock', async () => {
    expect((await service.create(dto, 7)).createdAt).toBe(now);
  });

  it('remembers the organizer', async () => {
    expect((await service.create(dto, 7)).organizer).toBe(organizer);
  });

  it('rejects a capacity over the limit', async () => {
    await expect(service.create({ ...dto, capacity: 101 }, 7)).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('rejects an event in the past', async () => {
    await expect(
      service.create({ ...dto, startsAt: new Date('2026-12-31T18:00:00Z') }, 7),
    ).rejects.toThrow('The event must be in the future');
  });

  it('publishes a draft only once', async () => {
    const { id } = await service.create(dto, 7);
    await service.publish(id);
    await expect(service.publish(id)).rejects.toThrow(ConflictException);
  });

  it('throws for a missing event', async () => {
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });
});
