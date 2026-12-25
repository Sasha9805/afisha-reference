import { Exclude } from 'class-transformer';
import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

export const EVENT_STATUSES = ['draft', 'published', 'cancelled'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 120 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'timestamptz' })
  startsAt: Date;

  @Column({ type: 'int' })
  capacity: number;

  @Column({ type: 'enum', enum: EVENT_STATUSES, default: 'draft' })
  status: EventStatus;

  @Column({ type: 'timestamptz' })
  createdAt: Date;

  @Exclude()
  @Column({ type: 'text', nullable: true })
  internalNote: string | null;

  // the table gets a column "organizerId"
  @ManyToOne(() => User, (user) => user.events, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  organizer: Relation<User>;
}
