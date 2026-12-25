import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';

export interface GraphQLAnswer {
  data: any;
  errors?: { message: string; path?: string[]; extensions: any }[];
}

export async function graphql(
  app: INestApplication<App>,
  query: string,
  bearer?: string,
): Promise<GraphQLAnswer> {
  const post = request(app.getHttpServer()).post('/graphql');
  if (bearer) post.set('Authorization', bearer);
  const { body } = await post.send({ query }).expect(200);
  return body;
}
