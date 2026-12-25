import { type BadRequestException, ValidationPipe } from '@nestjs/common';
import { VALIDATION } from '../../common/validation.js';
import { CreateEventDto } from './create-event.dto.js';

describe('CreateEventDto', () => {
  const pipe = new ValidationPipe(VALIDATION);
  const parse = (body: object): Promise<CreateEventDto> =>
    pipe.transform(body, { type: 'body', metatype: CreateEventDto });
  // names of the fields that were refused
  const wrong = (body: object) =>
    parse(body).then(
      () => [],
      (error: BadRequestException) =>
        Object.keys((error.getResponse() as { message: object }).message),
    );

  const good = {
    title: 'RN meetup',
    description: 'Talks and pizza',
    startsAt: '2099-02-01T18:00:00Z',
    capacity: 30,
  };

  it('makes an object of the class, with a real date', async () => {
    const dto = await parse(good);
    expect(dto).toBeInstanceOf(CreateEventDto);
    expect(dto.startsAt).toEqual(new Date('2099-02-01T18:00:00Z'));
  });

  it.each([
    ['no title', { title: undefined }, ['title']],
    ['a half of a person', { capacity: 1.5 }, ['capacity']],
    ['no seats', { capacity: 0 }, ['capacity']],
    ['a date in words', { startsAt: 'tomorrow' }, ['startsAt']],
    ['a field it does not know', { organizerId: 1 }, ['organizerId']],
    ['two mistakes', { capacity: -1, title: 5 }, ['title', 'capacity']],
  ])('refuses %s', async (_, change, fields) => {
    const refused = await wrong({ ...good, ...change });
    expect(new Set(refused)).toEqual(new Set(fields)); // the order is not ours
  });
});
