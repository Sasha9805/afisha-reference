import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import type { AuthUser } from '../auth/auth-user.js';
import { Clock } from '../common/clock.js';
import { violatedConstraint } from '../db/violated-constraint.js';
import { Event } from '../events/entities/event.entity.js';
import { EventsService } from '../events/events.service.js';
import type { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { Registration, UQ_USER_EVENT } from './entities/registration.entity.js';
import {
  RegistrationCancelled,
  RegistrationCreated,
} from './registration.events.js';
import { toSeats } from './to-seats.js';

@Injectable()
export class RegistrationsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
    private readonly users: UsersService,
    private readonly events: EventsService,
    private readonly emitter: EventEmitter2,
    private readonly clock: Clock,
  ) {}

  async register(
    eventId: number,
    { id, role }: AuthUser,
  ): Promise<Registration> {
    await this.events.findOne(eventId, { id, role }); // a draft of others is 404
    const user = await this.users.findOne(id);
    const registration = await this.takeSeat(eventId, user);
    // after the transaction: now the row is visible for everybody
    this.emitter.emit(
      RegistrationCreated.event,
      new RegistrationCreated(registration.id, eventId, id),
    );
    return registration;
  }

  private async takeSeat(eventId: number, user: User): Promise<Registration> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const event = await this.lockEvent(manager, eventId);
        this.checkOpen(event);

        const taken = await manager.countBy(Registration, {
          event: { id: eventId },
        });
        if (taken >= event.capacity) {
          throw new ConflictException(`Event ${eventId} has no free seats`, {
            errorCode: 'EVENT_FULL',
          });
        }

        return manager.save(
          manager.create(Registration, {
            user,
            event: { id: eventId },
          }),
        );
      });
    } catch (error) {
      if (violatedConstraint(error) === UQ_USER_EVENT) {
        throw new ConflictException('You are already registered', {
          errorCode: 'ALREADY_REGISTERED',
          cause: error,
        });
      }
      throw error;
    }
  }

  async cancel(eventId: number, userId: number): Promise<void> {
    const { affected } = await this.registrations.delete({
      event: { id: eventId },
      user: { id: userId },
    });
    if (!affected) {
      throw new NotFoundException('You are not registered', {
        errorCode: 'REGISTRATION_NOT_FOUND',
      });
    }
    this.emitter.emit(
      RegistrationCancelled.event,
      new RegistrationCancelled(eventId, userId),
    );
  }

  async seats(eventId: number, viewer?: AuthUser) {
    const event = await this.events.findOne(eventId, viewer);
    const taken = await this.registrations.countBy({ event: { id: eventId } });
    return toSeats(event.capacity, taken);
  }

  // for many events at once. An event without guests is not in the answer
  async countTaken(eventIds: number[]): Promise<Map<number, number>> {
    const rows = await this.registrations
      .createQueryBuilder('registration')
      .select('registration.eventId', 'eventId')
      .addSelect('COUNT(*)::int', 'taken') // otherwise COUNT comes as a string
      .where('registration.eventId IN (:...eventIds)', { eventIds })
      .groupBy('registration.eventId')
      .getRawMany<{ eventId: number; taken: number }>();
    return new Map(rows.map(({ eventId, taken }) => [eventId, taken]));
  }

  // SELECT … FOR UPDATE: the next request for the same event waits here
  // until this transaction ends
  private async lockEvent(manager: EntityManager, id: number): Promise<Event> {
    const event = await manager.findOne(Event, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!event) {
      throw new NotFoundException(`Event ${id} not found`, {
        errorCode: 'EVENT_NOT_FOUND',
      });
    }
    return event;
  }

  private checkOpen(event: Event): void {
    if (event.status !== 'published' || event.startsAt <= this.clock.now()) {
      throw new ConflictException(`Event ${event.id} is closed for sign-up`, {
        errorCode: 'EVENT_CLOSED',
      });
    }
  }
}
