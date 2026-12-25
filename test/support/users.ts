import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';

export const PASSWORD = 'correct horse';

export async function registerUser(app: INestApplication<App>, name: string) {
  const { body } = await request(app.getHttpServer())
    .post('/auth/register')
    .send({
      email: `${name.toLowerCase()}@example.com`,
      name,
      password: PASSWORD,
    })
    .expect(201);
  return body as { id: number };
}
