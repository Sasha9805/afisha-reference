import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { User, type UserRole } from '../../src/users/entities/user.entity.js';

export const PASSWORD = 'correct horse';

export interface TestUser {
  id: number;
  bearer: string; // value of the header Authorization
  refreshToken: string;
}

// registers and logs in through the API, like a real client
export async function createUser(
  app: INestApplication<App>,
  name: string,
  role: UserRole = 'user',
): Promise<TestUser> {
  const server = app.getHttpServer();
  const email = `${name.toLowerCase()}@example.com`;
  const { body: user } = await request(server)
    .post('/auth/register')
    .send({ email, name, password: PASSWORD })
    .expect(201);
  // before the login: the role is written into the token
  if (role !== 'user') {
    await app.get(DataSource).getRepository(User).update(user.id, { role });
  }
  const { body } = await request(server)
    .post('/auth/login')
    .send({ email, password: PASSWORD })
    .expect(200);
  return {
    id: user.id,
    bearer: `Bearer ${body.accessToken}`,
    refreshToken: body.refreshToken,
  };
}
