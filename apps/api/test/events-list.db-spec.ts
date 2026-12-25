import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Test, type TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { AuthUser } from '../src/auth/auth-user.js';
import { dbConfig } from '../src/config/db.config.js';
import { uploadsConfig } from '../src/config/uploads.config.js';
import { ListEventsQuery } from '../src/events/dto/list-events.query.js';
import { EventsModule } from '../src/events/events.module.js';
import { EventsService } from '../src/events/events.service.js';
import type { User } from '../src/users/entities/user.entity.js';
import { saveEvent, saveUser } from './support/builders.js';
import { startRollback } from './support/rollback.js';

// The module and the real PostgreSQL. No HTTP, no guards, no Redis
describe('List of events (database)', () => {
  let module: TestingModule;
  let dataSource: DataSource;
  let events: EventsService;
  let ann: User;
  let rollback: () => Promise<void>;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
          load: [uploadsConfig], // CoversStorage takes it from the global module
        }),
        TypeOrmModule.forRootAsync({
          useFactory: () => ({
            type: 'postgres',
            ...dbConfig(),
            autoLoadEntities: true,
          }),
        }),
        EventEmitterModule.forRoot(),
        CacheModule.register({ isGlobal: true }), // in memory
        EventsModule,
      ],
    }).compile();
    dataSource = module.get(DataSource);
    events = module.get(EventsService);
  });
  afterAll(() => module.close());

  beforeEach(async () => {
    rollback = await startRollback(dataSource);
    // the e2e tests clean before themselves, not after
    await dataSource.query('DELETE FROM registrations');
    await dataSource.query('DELETE FROM events');
    await dataSource.query('DELETE FROM users'); // user-1@… of another file
    ann = await saveUser(dataSource, { name: 'Ann', role: 'organizer' });
  });
  afterEach(() => rollback());

  const titles = async (query: Partial<ListEventsQuery>, viewer?: AuthUser) => {
    const page = await events.findAll(
      Object.assign(new ListEventsQuery(), query),
      viewer,
    );
    return page.items.map(({ title }) => title);
  };

  it('does not find a draft of another person by any text', async () => {
    await saveEvent(dataSource, { title: 'Open evening' });
    await saveEvent(dataSource, {
      title: 'Secret evening',
      description: 'A concert',
      status: 'draft',
      organizer: ann,
    });
    // the first finds it by the title, the second by the description
    expect(await titles({ q: 'evening' })).toEqual(['Open evening']);
    expect(await titles({ q: 'concert' })).toEqual([]);
    expect(await titles({ q: 'concert' }, ann)).toEqual(['Secret evening']);
  });

  it('looks for the text itself, not for a pattern', async () => {
    await saveEvent(dataSource, { title: '100% Nest' });
    await saveEvent(dataSource, { title: '1000 cats' });
    expect(await titles({ q: '0%' })).toEqual(['100% Nest']);
  });

  it('shows every event once, also if the dates are equal', async () => {
    for (const title of ['A', 'B', 'C', 'D', 'E']) {
      await saveEvent(dataSource, { title });
    }
    const seen: string[] = [];
    // one by one: a transaction has one connection
    for (const page of [1, 2, 3]) {
      seen.push(...(await titles({ page, limit: 2 })));
    }
    expect(seen).toEqual(['A', 'B', 'C', 'D', 'E']);
  });
});
