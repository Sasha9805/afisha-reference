import { Exclude, Expose } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { Event } from '../../events/entities/event.entity.js';

export const USER_ROLES = ['user', 'organizer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// fields of this group are shown only where the route asks for it
export const PRIVATE = 'private';

export const UQ_EMAIL = 'UQ_users_email';

@Entity('users')
@Unique(UQ_EMAIL, ['email'])
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Expose({ groups: [PRIVATE] })
  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  // select: false - ordinary queries do not even read it
  @Exclude()
  @Column({ type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Expose({ groups: [PRIVATE] })
  @Column({ type: 'enum', enum: USER_ROLES, default: 'user' })
  role: UserRole;

  @Expose({ groups: [PRIVATE] })
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => Event, (event) => event.organizer)
  events: Relation<Event[]>;
}
