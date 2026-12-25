import { buildSchema, parse, validate } from 'graphql';
import { maxRootFields } from './max-root-fields.js';

describe('maxRootFields', () => {
  const schema = buildSchema(`
    type Event { id: ID! title: String! }
    type Query { event: Event }
  `);
  const error = 'At most 2 root fields in one request';
  const check = (query: string) =>
    validate(schema, parse(query), [maxRootFields(2)]).map(
      ({ message }) => message,
    );

  it('counts the fields of the root only', () => {
    expect(check('{ a: event { id title } b: event { id title } }')).toEqual(
      [],
    );
  });

  it('refuses one more, with one error', () => {
    const query =
      '{ a: event { id } b: event { id } c: event { id } d: event { id } }';
    expect(check(query)).toEqual([error]);
  });

  it('sees the fields inside a fragment', () => {
    const query = `
      { ...Many }
      fragment Many on Query { a: event { id } b: event { id } c: event { id } }
    `;
    expect(check(query)).toEqual([error]);
  });
});
