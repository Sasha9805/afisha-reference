import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Clock } from '../common/clock.js';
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

  async findOneBy({ id }: { id: number }): Promise<Event | null> {
    return this.rows.get(id) ?? null;
  }
}

describe('EventsService', () => {
  let service: EventsService;
  const now = new Date('2027-01-01T10:00:00Z');

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        { provide: getRepositoryToken(Event), useClass: FakeEventsRepository },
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
    expect((await service.create(dto)).createdAt).toBe(now);
  });

  it('rejects a capacity over the limit', async () => {
    await expect(service.create({ ...dto, capacity: 101 })).rejects.toThrow(
      UnprocessableEntityException,
    );
  });

  it('rejects an event in the past', async () => {
    await expect(
      service.create({ ...dto, startsAt: new Date('2026-12-31T18:00:00Z') }),
    ).rejects.toThrow('The event must be in the future');
  });

  it('publishes a draft only once', async () => {
    const { id } = await service.create(dto);
    await service.publish(id);
    await expect(service.publish(id)).rejects.toThrow(ConflictException);
  });

  it('throws for a missing event', async () => {
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });
});
