import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { getRepositoryToken } from '@nestjs/typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { Clock } from '../common/clock.js';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { CoversStorage } from './covers.storage.js';
import { Event } from './entities/event.entity.js';
import { EventsCache } from './events.cache.js';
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
  const ann = { id: 7, role: 'organizer' } as const;
  const now = new Date('2027-01-01T10:00:00Z');

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useClass: FakeEventsRepository },
        { provide: UsersService, useValue: { findOne: async () => organizer } },
        { provide: Clock, useValue: { now: () => now } },
        { provide: EventsCache, useValue: {} }, // not used in these tests
        { provide: CoversStorage, useValue: {} },
        EventEmitter2,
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

  it('creates a draft', async () => {
    expect((await service.create(dto, 7)).status).toBe('draft');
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
    await service.publish(id, ann);
    await expect(service.publish(id, ann)).rejects.toThrow(ConflictException);
  });

  it('lets only the organizer and an admin change an event', async () => {
    const { id } = await service.create(dto, 7);
    await service.publish(id, ann);
    const change = (user: AuthUser) => service.update(id, { title: 'X' }, user);
    await expect(change({ id: 8, role: 'organizer' })).rejects.toThrow(
      ForbiddenException,
    );
    expect((await change({ id: 1, role: 'admin' })).title).toBe('X');
  });

  it('hides a draft from everybody else', async () => {
    const { id } = await service.create(dto, 7);
    await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
    expect((await service.findOne(id, ann)).id).toBe(id);
  });

  it('throws for a missing event', async () => {
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });
});
