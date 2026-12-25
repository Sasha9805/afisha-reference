import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { User } from '../src/users/entities/user.entity.js';
import { createTestApp } from './support/create-app.js';
import { PASSWORD, createUser } from './support/users.js';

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
    await createUser(app, 'Ann');
    const { body } = await post('/auth/register', {
      ...ann,
      email: 'ANN@example.com',
    }).expect(409);
    expect(body).toMatchObject({ errorCode: 'EMAIL_TAKEN' });
  });

  it('gives a token for the right password', async () => {
    await createUser(app, 'Ann');
    const { body } = await post('/auth/login', {
      email: 'Ann@example.com',
      password: PASSWORD,
    }).expect(200);
    expect(body).toEqual({ accessToken: expect.any(String), expiresIn: 900 });

    const payload = app.get(JwtService).decode(body.accessToken);
    expect(Object.keys(payload)).toEqual(['sub', 'role', 'iat', 'exp']);
    expect(payload).toMatchObject({ sub: 1, role: 'user' });
    expect(payload.exp - payload.iat).toBe(900);
  });

  it('answers the same for a wrong password and an unknown e-mail', async () => {
    await createUser(app, 'Ann');
    for (const email of ['ann@example.com', 'nobody@example.com']) {
      const { body } = await post('/auth/login', {
        email,
        password: 'wrong password',
      }).expect(401);
      expect(body).toMatchObject({
        errorCode: 'WRONG_CREDENTIALS',
        message: 'Wrong e-mail or password',
      });
    }
  });

  describe('guard', () => {
    const me = (authorization: string) =>
      request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', authorization);

    it('lets in with a token and knows who it is', async () => {
      const ann = await createUser(app, 'Ann');
      const { body } = await me(ann.bearer).expect(200);
      expect(body).toMatchObject({ id: ann.id, email: 'ann@example.com' });
    });

    it('explains a refusal with a code', async () => {
      const jwt = app.get(JwtService);
      const expired = jwt.sign({ sub: 1, role: 'user' }, { expiresIn: -1 });
      const foreign = jwt.sign({ sub: 1 }, { secret: 'x'.repeat(32) });
      for (const [authorization, errorCode] of [
        ['', 'TOKEN_MISSING'],
        ['Basic YW5uOjEyMw==', 'TOKEN_MISSING'],
        [`Bearer ${expired}`, 'TOKEN_EXPIRED'],
        [`Bearer ${foreign}`, 'TOKEN_INVALID'],
      ]) {
        const { body } = await me(authorization).expect(401);
        expect(body).toMatchObject({ errorCode });
      }
    });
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
