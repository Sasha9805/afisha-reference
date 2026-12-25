import { Inject, Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { Event } from './entities/event.entity.js';
import { EVENTS_LIMITS, type EventsLimits } from './events.constants.js';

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
      startsAt: new Date(dto.startsAt),
      capacity: Math.min(dto.capacity, this.limits.maxCapacity),
      status: 'draft',
      createdAt: this.clock.now(),
    };
    this.events.push(event);
    return event;
  }

  findAll(): Event[] {
    return this.events;
  }

  findOne(id: number): Event | undefined {
    return this.events.find((event) => event.id === id);
  }

  update(id: number, dto: UpdateEventDto): Event | undefined {
    const event = this.findOne(id);
    if (!event) return undefined;

    const { startsAt, ...rest } = dto;
    Object.assign(event, rest);
    if (startsAt) event.startsAt = new Date(startsAt);
    event.capacity = Math.min(event.capacity, this.limits.maxCapacity);
    return event;
  }

  remove(id: number): void {
    const index = this.events.findIndex((event) => event.id === id);
    if (index !== -1) this.events.splice(index, 1);
  }
}
