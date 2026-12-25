import type { DataSource } from 'typeorm';
import { Event } from '../../src/events/entities/event.entity.js';
import { User } from '../../src/users/entities/user.entity.js';

let counter = 0; // unique e-mails without inventing them

// A test writes only what matters for it; the rest is here
export function saveUser(
  dataSource: DataSource,
  values: Partial<User> = {},
): Promise<User> {
  counter += 1;
  return dataSource.getRepository(User).save({
    name: `User ${counter}`,
    email: `user-${counter}@example.com`,
    passwordHash: '!', // nobody can log in with it
    ...values,
  });
}

export async function saveEvent(
  dataSource: DataSource,
  values: Partial<Event> = {},
): Promise<Event> {
  return dataSource.getRepository(Event).save({
    title: 'RN meetup',
    description: 'Talks and pizza',
    startsAt: new Date('2099-02-01T18:00:00Z'),
    capacity: 30,
    status: 'published',
    ...values,
    organizer: values.organizer ?? (await saveUser(dataSource)),
  });
}
