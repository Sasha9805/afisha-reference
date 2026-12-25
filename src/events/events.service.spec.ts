import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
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

  const dto = {
    title: 'RN meetup',
    description: 'Talks and pizza',
    startsAt: new Date('2027-02-01T18:00:00Z'),
    capacity: 30,
  };

  it('takes the time of creation from the clock', () => {
    expect(service.create(dto).createdAt).toBe(now);
  });

  it('rejects a capacity over the limit', () => {
    expect(() => service.create({ ...dto, capacity: 101 })).toThrow(
      UnprocessableEntityException,
    );
  });

  it('rejects an event in the past', () => {
    expect(() =>
      service.create({ ...dto, startsAt: new Date('2026-12-31T18:00:00Z') }),
    ).toThrow('The event must be in the future');
  });

  it('publishes a draft only once', () => {
    const { id } = service.create(dto);
    service.publish(id);
    expect(() => service.publish(id)).toThrow(ConflictException);
  });

  it('throws for a missing event', () => {
    expect(() => service.findOne(99)).toThrow(NotFoundException);
  });
});
