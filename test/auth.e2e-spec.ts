import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { Session } from '../src/auth/entities/session.entity.js';
import { SessionsService } from '../src/auth/sessions.service.js';
import { User } from '../src/users/entities/user.entity.js';
import { createTestApp } from './support/create-app.js';
import { createUser, PASSWORD, type TestUser } from './support/users.js';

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
    expect(body).toEqual({
      accessToken: expect.any(String),
      expiresIn: 900,
      refreshToken: expect.any(String),
    });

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

  it('does not trust the algorithm written in the token', async () => {
    const encode = (part: object) =>
      Buffer.from(JSON.stringify(part)).toString('base64url');
    const header = encode({ alg: 'none', typ: 'JWT' });
    const payload = encode({ sub: 1, role: 'admin', exp: 4_000_000_000 });
    const { body } = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${header}.${payload}.`)
      .expect(401);
    expect(body).toMatchObject({ errorCode: 'TOKEN_INVALID' });
  });

  describe('sessions', () => {
    let user: TestUser;
    const refresh = (refreshToken: string) =>
      post('/auth/refresh', { refreshToken });
    const sessions = () => app.get(DataSource).getRepository(Session);

    beforeEach(async () => {
      user = await createUser(app, 'Ann');
    });

    it('gives a new pair, the new token works', async () => {
      const first = await refresh(user.refreshToken).expect(200);
      expect(first.body.refreshToken).not.toBe(user.refreshToken);
      await refresh(first.body.refreshToken).expect(200);
      expect(await sessions().count()).toBe(1);
    });

    it('an old token closes the whole session', async () => {
      const { body: fresh } = await refresh(user.refreshToken).expect(200);
      const { body } = await refresh(user.refreshToken).expect(401);
      expect(body).toMatchObject({ errorCode: 'SESSION_ENDED' });
      await refresh(fresh.refreshToken).expect(401);
      expect(await sessions().count()).toBe(0);
    });

    it('keeps only a hash in the database', async () => {
      const [, secret] = user.refreshToken.split('.');
      const [session] = await sessions().find();
      expect(session.tokenHash).toHaveLength(64);
      expect(JSON.stringify(session)).not.toContain(secret);
    });

    it('refuses an expired session and a strange token', async () => {
      const [{ id }] = await sessions().find();
      await sessions().update(id, { expiresAt: new Date(0) });
      await refresh(user.refreshToken).expect(401);
      await refresh('abc.def').expect(401);
      await refresh('').expect(401);
    });

    it('deletes only expired sessions at night', async () => {
      await createUser(app, 'Boris');
      const [{ id }] = await sessions().findBy({ user: { id: user.id } });
      await sessions().update(id, { expiresAt: new Date(0) });
      await app.get(SessionsService).removeExpired();
      expect(await sessions().count()).toBe(1);
      expect(await sessions().existsBy({ id })).toBe(false);
    });

    it('logs out here and everywhere', async () => {
      const { refreshToken } = user;
      await post('/auth/logout', { refreshToken }).expect(204);
      await refresh(refreshToken).expect(401);

      const login = { email: 'ann@example.com', password: PASSWORD };
      const phone = await post('/auth/login', login).expect(200);
      const tablet = await post('/auth/login', login).expect(200);
      await post('/auth/logout-all', {}).expect(401);
      await post('/auth/logout-all', {})
        .set('Authorization', user.bearer)
        .expect(204);
      await refresh(phone.body.refreshToken).expect(401);
      await refresh(tablet.body.refreshToken).expect(401);
    });

    it('a new role comes with the next refresh', async () => {
      const users = app.get(DataSource).getRepository(User);
      await users.update(user.id, { role: 'organizer' });
      const { body } = await refresh(user.refreshToken).expect(200);
      expect(app.get(JwtService).decode(body.accessToken)).toMatchObject({
        role: 'organizer',
      });
    });
  });

  it('stops guessing a password after five tries', async () => {
    const guess = (email: string) =>
      post('/auth/login', { email, password: 'wrong password' });
    for (let i = 0; i < 5; i++) await guess('ann@example.com').expect(401);

    // other letters are the same account
    const { body, headers } = await guess(' ANN@example.com').expect(429);
    expect(body).toMatchObject({ errorCode: 'TOO_MANY_REQUESTS' });
    expect(headers['retry-after']).toBe('60');
    await guess('boris@example.com').expect(401);
  });

  it('answers with safe headers and names only known web pages', async () => {
    const health = (origin: string) =>
      request(app.getHttpServer()).get('/health').set('Origin', origin);
    const known = await health('https://afisha.example.com').expect(200);
    const unknown = await health('https://evil.example.com').expect(200);
    const ALLOW = 'access-control-allow-origin';
    expect(known.headers[ALLOW]).toBe('https://afisha.example.com');
    expect(unknown.headers).not.toHaveProperty(ALLOW);
    expect(known.headers).not.toHaveProperty('x-powered-by');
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
