import { Expose } from 'class-transformer';
import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Event } from '../../events/entities/event.entity.js';

export const USER_ROLES = ['user', 'organizer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// fields of this group are shown only where the route asks for it
export const PRIVATE = 'private';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Expose({ groups: [PRIVATE] })
  @Column({ type: 'varchar', length: 254, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Expose({ groups: [PRIVATE] })
  @Column({ type: 'enum', enum: USER_ROLES, default: 'user' })
  role: UserRole;

  @OneToMany(() => Event, (event) => event.organizer)
  events: Relation<Event[]>;
}
