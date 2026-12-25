import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { violatedConstraint } from '../db/violated-constraint.js';
import { Event } from '../events/entities/event.entity.js';
import { UQ_EMAIL, User, type UserRole } from './entities/user.entity.js';

type NewUser = Pick<User, 'email' | 'name' | 'passwordHash'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async create(user: NewUser): Promise<User> {
    try {
      return await this.users.save(this.users.create(user));
    } catch (error) {
      if (violatedConstraint(error) === UQ_EMAIL) {
        throw new ConflictException('This e-mail is already used', {
          errorCode: 'EMAIL_TAKEN',
          cause: error,
        });
      }
      throw error;
    }
  }

  // the user and only the published events of this user
  async findProfile(id: number): Promise<User> {
    const user = await this.users
      .createQueryBuilder('user')
      .leftJoinAndSelect(
        'user.events',
        'event',
        'event.status = :status', // a condition of the JOIN, not of WHERE
        { status: 'published' },
      )
      .where('user.id = :id', { id })
      .orderBy('event.startsAt', 'ASC')
      .getOne();
    if (!user) throw this.notFound(id);
    return user;
  }

  async findProfileV2(id: number) {
    const { name } = await this.findOne(id);
    const eventsCount = await this.users.manager.countBy(Event, {
      organizer: { id },
      status: 'published',
    });
    // field by field: `{ ...user }` would lose the class and show the e-mail
    return { id, name, eventsCount };
  }

  async findOne(id: number): Promise<User> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw this.notFound(id);
    return user;
  }

  async setRole(id: number, role: UserRole): Promise<User> {
    const user = await this.findOne(id);
    user.role = role;
    return this.users.save(user);
  }

  // the only query that reads the hash
  findForLogin(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  private notFound(id: number): NotFoundException {
    return new NotFoundException(`User ${id} not found`, {
      errorCode: 'USER_NOT_FOUND',
    });
  }
}
