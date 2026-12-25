import {
  type INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { VALIDATION } from '../common/validation.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

// A slice: real HTTP, routes, pipes and decorators; no database behind.
// The guards are in AuthModule, and it is not here: nobody checks the rights
describe('EventsController', () => {
  let app: INestApplication<App>;
  const user = { id: 7, role: 'organizer' };
  const service = {
    create: vi.fn(),
    findOne: vi.fn(),
    findUpcoming: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  // once for all tests: they do not change the application
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        { provide: EventsService, useValue: service },
        { provide: APP_PIPE, useValue: new ValidationPipe(VALIDATION) },
      ],
    }).compile();
    app = module.createNestApplication();
    // instead of AuthGuard
    app.use((req: Request, _: Response, next: NextFunction) => {
      Object.assign(req, { user });
      next();
    });
    await app.init();
  });
  beforeEach(() => vi.resetAllMocks());
  afterAll(() => app.close());

  it('answers 201 and says where the new event is', async () => {
    service.create.mockResolvedValue({ id: 3 });
    await request(app.getHttpServer())
      .post('/events')
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
      })
      .expect(201)
      .expect('Location', '/events/3');
    // the organizer is the one who sends, and the date is a Date already
    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({ startsAt: new Date('2099-02-01T18:00:00Z') }),
      7,
    );
  });

  it('«upcoming» is a route, not an id', async () => {
    service.findUpcoming.mockResolvedValue([{ id: 1 }]);
    const { body } = await request(app.getHttpServer())
      .get('/events/upcoming')
      .expect(200)
      .expect('Cache-Control', 'public, max-age=30');
    expect(body).toEqual({ items: [{ id: 1 }], count: 1 });
    expect(service.findUpcoming).toHaveBeenCalledWith(90);
  });

  it.each(['abc', '0', '-1', '2147483648'])(
    'does not bother the service with id %s',
    async (id) => {
      await request(app.getHttpServer()).get(`/events/${id}`).expect(400);
      expect(service.findOne).not.toHaveBeenCalled();
    },
  );

  it('refuses to change nothing', () =>
    request(app.getHttpServer()).patch('/events/1').send({}).expect(400));

  it('answers 204 without a body after a deletion', async () => {
    const { text } = await request(app.getHttpServer())
      .delete('/events/1')
      .expect(204);
    expect(text).toBe('');
    expect(service.remove).toHaveBeenCalledWith(1, user);
  });

  it('gives the errors of the service to the client', () => {
    service.findOne.mockRejectedValue(new NotFoundException());
    return request(app.getHttpServer()).get('/events/1').expect(404);
  });
});
