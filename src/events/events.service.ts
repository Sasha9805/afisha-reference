import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { Event } from './entities/event.entity.js';
import { eventsConfig } from './events.config.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class EventsService {
  private readonly events: Event[] = [];
  private nextId = 1;

  constructor(
    private readonly clock: Clock,
    @Inject(eventsConfig.KEY)
    private readonly config: ConfigType<typeof eventsConfig>,
  ) {}

  create(dto: CreateEventDto): Event {
    this.checkCapacity(dto.capacity);
    this.checkStartsAt(dto.startsAt);
    const event = Object.assign(new Event(), dto, {
      id: this.nextId++,
      status: 'draft' as const,
      createdAt: this.clock.now(),
    });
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

  findOne(id: number): Event {
    const event = this.events.find((event) => event.id === id);
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`, {
        errorCode: 'EVENT_NOT_FOUND',
      });
    }
    return event;
  }

  update(id: number, dto: UpdateEventDto): Event {
    const event = this.findOne(id);
    if (dto.capacity !== undefined) this.checkCapacity(dto.capacity);
    return Object.assign(event, dto);
  }

  reschedule(id: number, startsAt: Date): Event {
    const event = this.findOne(id);
    this.checkStartsAt(startsAt);
    event.startsAt = startsAt;
    return event;
  }

  publish(id: number): Event {
    const event = this.findOne(id);
    if (event.status !== 'draft') {
      throw new ConflictException(`Event ${id} is already ${event.status}`, {
        errorCode: 'EVENT_NOT_DRAFT',
      });
    }
    event.status = 'published';
    return event;
  }

  remove(id: number): void {
    const event = this.findOne(id);
    this.events.splice(this.events.indexOf(event), 1);
  }

  private checkCapacity(capacity: number): void {
    const { maxCapacity } = this.config;
    if (capacity > maxCapacity) {
      throw new UnprocessableEntityException(
        `Capacity must not be greater than ${maxCapacity}`,
        { errorCode: 'CAPACITY_OVER_LIMIT' },
      );
    }
  }

  private checkStartsAt(startsAt: Date): void {
    if (startsAt <= this.clock.now()) {
      throw new UnprocessableEntityException(
        'The event must be in the future',
        {
          errorCode: 'EVENT_IN_THE_PAST',
        },
      );
    }
  }
}
