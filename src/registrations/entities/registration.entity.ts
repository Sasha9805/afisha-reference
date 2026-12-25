import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { Event } from '../../events/entities/event.entity.js';
import { User } from '../../users/entities/user.entity.js';

// the names are written out, because the code compares with them
export const UQ_USER_EVENT = 'UQ_registrations_user_event';
export const FK_EVENT = 'FK_registrations_event';

@Entity('registrations')
@Unique(UQ_USER_EVENT, ['user', 'event'])
export class Registration {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ foreignKeyConstraintName: 'FK_registrations_user' })
  user: Relation<User>;

  @ManyToOne(() => Event, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ foreignKeyConstraintName: FK_EVENT })
  event: Relation<Event>;

  @Column({ type: 'timestamptz' })
  createdAt: Date;
}
