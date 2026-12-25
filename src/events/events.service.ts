import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { And, LessThanOrEqual, MoreThan, Repository } from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { Clock } from '../common/clock.js';
import { escapeLike } from '../common/escape-like.js';
import type { Page } from '../common/page.js';
import { CoversStorage } from './covers.storage.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { Event } from './entities/event.entity.js';
import { UsersService } from '../users/users.service.js';
import { canManage, canSee } from './event-access.js';
import { EventChanged } from './event-changed.js';
import { EventsCache } from './events.cache.js';
import { eventsConfig } from './events.config.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly events: Repository<Event>,
    private readonly users: UsersService,
    private readonly clock: Clock,
    private readonly cache: EventsCache,
    private readonly covers: CoversStorage,
    private readonly emitter: EventEmitter2,
    @Inject(eventsConfig.KEY)
    private readonly config: ConfigType<typeof eventsConfig>,
  ) {}

  async create(dto: CreateEventDto, organizerId: number): Promise<Event> {
    this.checkCapacity(dto.capacity);
    this.checkStartsAt(dto.startsAt);
    const event = this.events.create(dto);
    event.status = 'draft';
    event.organizer = await this.users.findOne(organizerId);
    return this.events.save(event);
  }

  async findAll(
    query: ListEventsQuery,
    viewer?: AuthUser,
  ): Promise<Page<Event>> {
    const { status, organizerId, q, from, to, sort, page, limit } = query;
    // Only guests: a user may see own drafts, and they are not for others.
    // Free text and dates are almost never repeated, no use to keep them
    if (viewer || q || from || to) return this.queryAll(query, viewer);
    const name = JSON.stringify([status, organizerId, sort, page, limit]);
    return this.cache.remember(`list:${name}`, () => this.queryAll(query));
  }

  private async queryAll(
    query: ListEventsQuery,
    viewer?: AuthUser,
  ): Promise<Page<Event>> {
    const { status, organizerId, q, from, to, sort, page, limit } = query;
    const builder = this.events
      .createQueryBuilder('event')
      .innerJoinAndSelect('event.organizer', 'organizer');

    // the same rule as canSee(), but in SQL: the pages must be right
    if (viewer?.role !== 'admin') {
      builder.andWhere(
        "(event.status <> 'draft' OR organizer.id = :viewerId)",
        { viewerId: viewer?.id ?? null },
      );
    }
    if (status) builder.andWhere('event.status = :status', { status });
    if (organizerId) {
      builder.andWhere('organizer.id = :organizerId', { organizerId });
    }
    if (from) builder.andWhere('event.startsAt >= :from', { from });
    if (to) builder.andWhere('event.startsAt < :to', { to });
    if (q) {
      // keep the brackets around OR: AND is stronger
      builder.andWhere(
        '(event.title ILIKE :pattern OR event.description ILIKE :pattern)',
        { pattern: `%${escapeLike(q)}%` },
      );
    }

    const direction = sort.startsWith('-') ? 'DESC' : 'ASC';
    const [items, total] = await builder
      .orderBy(`event.${sort.replace('-', '')}`, direction)
      .addOrderBy('event.id', 'ASC') // equal values must not jump between pages
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, count: items.length, total, page, limit };
  }

  async findUpcoming(days: number): Promise<Event[]> {
    return this.cache.remember(`upcoming:${days}`, () =>
      this.queryUpcoming(days),
    );
  }

  private async queryUpcoming(days: number): Promise<Event[]> {
    const now = this.clock.now();
    const until = new Date(now.getTime() + days * DAY_MS);
    return this.events.find({
      where: {
        status: 'published',
        startsAt: And(MoreThan(now), LessThanOrEqual(until)),
      },
      relations: { organizer: true },
      order: { startsAt: 'ASC' },
    });
  }

  async findOne(id: number, viewer?: AuthUser): Promise<Event> {
    const event = await this.events.findOne({
      where: { id },
      relations: { organizer: true },
    });
    // a stranger must not learn that the draft exists: 404, not 403
    if (!event || !canSee(event, viewer)) throw this.notFound(id);
    return event;
  }

  async update(
    id: number,
    dto: UpdateEventDto,
    user: AuthUser,
  ): Promise<Event> {
    const event = await this.findManaged(id, user);
    if (dto.capacity !== undefined) this.checkCapacity(dto.capacity);
    return this.saveChanged(Object.assign(event, dto));
  }

  async reschedule(id: number, startsAt: Date, user: AuthUser): Promise<Event> {
    const event = await this.findManaged(id, user);
    this.checkStartsAt(startsAt);
    event.startsAt = startsAt;
    return this.saveChanged(event);
  }

  async publish(id: number, user: AuthUser): Promise<Event> {
    const event = await this.findManaged(id, user);
    if (event.status !== 'draft') {
      throw new ConflictException(`Event ${id} is already ${event.status}`, {
        errorCode: 'EVENT_NOT_DRAFT',
      });
    }
    event.status = 'published';
    return this.saveChanged(event);
  }

  async setCover(
    id: number,
    file: Express.Multer.File,
    user: AuthUser,
  ): Promise<Event> {
    const event = await this.findManaged(id, user);
    const old = event.coverPath;
    event.coverPath = await this.covers.save(file);
    const saved = await this.saveChanged(event);
    // the old file goes last: a failure above leaves the old cover in place
    if (old) await this.covers.remove(old);
    return saved;
  }

  async remove(id: number, user: AuthUser): Promise<void> {
    await this.findManaged(id, user);
    // the row stays, only "deletedAt" is set
    await this.events.softDelete({ id });
    this.emitter.emit(EventChanged.event, new EventChanged(id));
  }

  private async saveChanged(event: Event): Promise<Event> {
    const saved = await this.events.save(event);
    this.emitter.emit(EventChanged.event, new EventChanged(event.id));
    return saved;
  }

  // every change of an event goes through here
  private async findManaged(id: number, user: AuthUser): Promise<Event> {
    const event = await this.findOne(id, user);
    if (!canManage(event, user)) {
      throw new ForbiddenException('This is not your event', {
        errorCode: 'NOT_YOUR_EVENT',
      });
    }
    return event;
  }

  private notFound(id: number): NotFoundException {
    return new NotFoundException(`Event ${id} not found`, {
      errorCode: 'EVENT_NOT_FOUND',
    });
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
