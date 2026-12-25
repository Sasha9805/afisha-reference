import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Clock } from '../common/clock.js';
import { violatedConstraint } from '../db/violated-constraint.js';
import { Event } from '../events/entities/event.entity.js';
import { UsersService } from '../users/users.service.js';
import { Registration, UQ_USER_EVENT } from './entities/registration.entity.js';

@Injectable()
export class RegistrationsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
    private readonly users: UsersService,
    private readonly clock: Clock,
  ) {}

  async register(eventId: number, userId: number): Promise<Registration> {
    const user = await this.users.findOne(userId);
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
            createdAt: this.clock.now(),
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
  }

  async seats(eventId: number) {
    const event = await this.dataSource.manager.findOneBy(Event, {
      id: eventId,
    });
    if (!event) throw this.eventNotFound(eventId);
    const taken = await this.registrations.countBy({ event: { id: eventId } });
    return {
      capacity: event.capacity,
      taken,
      free: Math.max(event.capacity - taken, 0),
    };
  }

  // SELECT … FOR UPDATE: the next request for the same event waits here
  // until this transaction ends
  private async lockEvent(manager: EntityManager, id: number): Promise<Event> {
    const event = await manager.findOne(Event, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!event) throw this.eventNotFound(id);
    return event;
  }

  private checkOpen(event: Event): void {
    if (event.status !== 'published' || event.startsAt <= this.clock.now()) {
      throw new ConflictException(`Event ${event.id} is closed for sign-up`, {
        errorCode: 'EVENT_CLOSED',
      });
    }
  }

  private eventNotFound(id: number): NotFoundException {
    return new NotFoundException(`Event ${id} not found`, {
      errorCode: 'EVENT_NOT_FOUND',
    });
  }
}
