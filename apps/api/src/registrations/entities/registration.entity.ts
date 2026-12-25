import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { Event } from '../../events/entities/event.entity.js';
import { User } from '../../users/entities/user.entity.js';

// the name is written out, because the code compares with it
export const UQ_USER_EVENT = 'UQ_registrations_user_event';

@Entity('registrations')
@Unique(UQ_USER_EVENT, ['user', 'event'])
@Index('IDX_registrations_event', ['event'])
export class Registration {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ foreignKeyConstraintName: 'FK_registrations_user' })
  user: Relation<User>;

  @ManyToOne(() => Event, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ foreignKeyConstraintName: 'FK_registrations_event' })
  event: Relation<Event>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
