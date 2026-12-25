import { readdir, rm } from 'node:fs/promises';
import type { INestApplication } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { uploadsConfig } from '../src/config/uploads.config.js';
import { createTestApp } from './support/create-app.js';
import { createUser, type TestUser } from './support/users.js';

// the smallest real picture: 1 x 1
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

describe('Cover of an event (e2e)', () => {
  let app: INestApplication<App>;
  let ann: TestUser;
  let dir: string;

  beforeEach(async () => {
    app = await createTestApp();
    dir = app.get<ConfigType<typeof uploadsConfig>>(
      uploadsConfig.KEY,
    ).coversDir;
    ann = await createUser(app, 'Ann', 'organizer');
    await request(app.getHttpServer())
      .post('/events')
      .set('Authorization', ann.bearer)
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
      })
      .expect(201);
  });

  afterEach(async () => {
    await app.close();
    await rm(dir, { recursive: true, force: true });
  });

  const put = (user: TestUser, content: Buffer, filename = 'cover.png') =>
    request(app.getHttpServer())
      .put('/events/1/cover')
      .set('Authorization', user.bearer)
      .attach('cover', content, { filename, contentType: 'image/png' });

  it('saves the picture, serves it and deletes the old one', async () => {
    const first = await put(ann, PNG, '../../../evil.png').expect(200);
    expect(first.body.coverUrl).toMatch(/^\/covers\/[\w-]{36}\.png$/);
    expect(first.body).not.toHaveProperty('coverPath');

    const server = app.getHttpServer();
    const file = await request(server).get(first.body.coverUrl).expect(200);
    expect(file.headers['content-type']).toBe('image/png');
    expect(file.body).toEqual(PNG);

    const second = await put(ann, PNG).expect(200);
    await request(server).get(first.body.coverUrl).expect(404);
    await request(server).get(second.body.coverUrl).expect(200);
  });

  it('refuses what is not a picture, too big or not yours', async () => {
    const html = Buffer.from('<script>alert(1)</script>');
    const { body } = await put(ann, html).expect(422);
    expect(body).toMatchObject({ errorCode: 'COVER_NOT_IMAGE' });
    await put(ann, Buffer.alloc(3 * 1024 * 1024)).expect(413);
    const boris = await createUser(app, 'Boris', 'organizer');
    await put(boris, PNG).expect(404); // a draft of Ann
    expect(await readdir(dir)).toEqual([]);
  });
});
