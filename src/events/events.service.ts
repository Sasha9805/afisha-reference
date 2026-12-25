import { Inject, Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { Event } from './entities/event.entity.js';
import { EVENTS_LIMITS, type EventsLimits } from './events.constants.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class EventsService {
  private readonly events: Event[] = [];
  private nextId = 1;

  constructor(
    private readonly clock: Clock,
    @Inject(EVENTS_LIMITS) private readonly limits: EventsLimits,
  ) {}

  create(dto: CreateEventDto): Event {
    const event: Event = {
      id: this.nextId++,
      title: dto.title,
      description: dto.description,
      startsAt: dto.startsAt,
      capacity: Math.min(dto.capacity, this.limits.maxCapacity),
      status: 'draft',
      createdAt: this.clock.now(),
    };
    this.events.push(event);
    return event;
  }

  findAll(query: ListEventsQuery): Event[] {
    const { status, limit } = query;
    const found = status
      ? this.events.filter((event) => event.status === status)
      : this.events;
    return found.slice(0, limit);
  }

  findUpcoming(days: number): Event[] {
    const now = this.clock.now();
    const until = new Date(now.getTime() + days * DAY_MS);
    return this.events
      .filter(
        ({ status, startsAt }) =>
          status === 'published' && startsAt > now && startsAt <= until,
      )
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  findOne(id: number): Event | undefined {
    return this.events.find((event) => event.id === id);
  }

  update(id: number, dto: UpdateEventDto): Event | undefined {
    const event = this.findOne(id);
    if (!event) return undefined;

    Object.assign(event, dto);
    event.capacity = Math.min(event.capacity, this.limits.maxCapacity);
    return event;
  }

  reschedule(id: number, startsAt: Date): Event | undefined {
    const event = this.findOne(id);
    if (event) event.startsAt = startsAt;
    return event;
  }

  publish(id: number): Event | undefined {
    const event = this.findOne(id);
    if (event) event.status = 'published';
    return event;
  }

  remove(id: number): void {
    const index = this.events.findIndex((event) => event.id === id);
    if (index !== -1) this.events.splice(index, 1);
  }
}
