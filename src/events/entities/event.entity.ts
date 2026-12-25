import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

export const EVENT_STATUSES = ['draft', 'published', 'cancelled'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

@Entity('events')
@Index('IDX_events_status_startsAt', ['status', 'startsAt'])
@Index('IDX_events_organizer', ['organizer'])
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

  // these three are filled by TypeORM and the database, not by our code
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Exclude()
  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;

  @Exclude()
  @Column({ type: 'text', nullable: true })
  internalNote: string | null;

  // the name of the file; the client gets `coverUrl`
  @Exclude()
  @Column({ type: 'varchar', length: 60, nullable: true })
  coverPath: string | null;

  // the plugin does not see getters
  @ApiProperty({ type: String, nullable: true })
  @Expose()
  get coverUrl(): string | null {
    return this.coverPath ? `/covers/${this.coverPath}` : null;
  }

  // the table gets a column "organizerId"
  @ManyToOne(() => User, (user) => user.events, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  organizer: Relation<User>;
}
