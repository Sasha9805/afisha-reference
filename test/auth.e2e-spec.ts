import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { User } from '../src/users/entities/user.entity.js';
import { createTestApp } from './support/create-app.js';
import { PASSWORD, registerUser } from './support/users.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(path).send(body);

  const ann = { email: 'ann@example.com', name: 'Ann', password: PASSWORD };

  it('registers a user and never shows the password or its hash', async () => {
    const { body } = await post('/auth/register', ann).expect(201);
    expect(body).toEqual({
      id: 1,
      email: 'ann@example.com',
      name: 'Ann',
      role: 'user',
      createdAt: expect.any(String),
    });

    const users = app.get(DataSource).getRepository(User);
    const row = await users.findOneOrFail({
      where: { id: 1 },
      select: { passwordHash: true },
    });
    expect(row.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it('answers 409 for a used e-mail, also in other letters', async () => {
    await registerUser(app, 'Ann');
    const { body } = await post('/auth/register', {
      ...ann,
      email: 'ANN@example.com',
    }).expect(409);
    expect(body).toMatchObject({ errorCode: 'EMAIL_TAKEN' });
  });

  it('does not let a user choose a role', async () => {
    const { body } = await post('/auth/register', {
      ...ann,
      role: 'admin',
    }).expect(400);
    expect(body.details).toEqual({
      role: ['property role should not exist'],
    });
  });
});
