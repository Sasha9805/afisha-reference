import { loadEvents } from './events';
import { sampleEvents } from './sample-events';

const fetchMock = jest.fn<Promise<Response>, [Request]>();
beforeEach(() => {
  fetchMock.mockReset();
  jest.spyOn(globalThis, 'fetch').mockImplementation(fetchMock as typeof fetch);
});
afterEach(() => jest.restoreAllMocks());

const answer = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

test('without an address shows the examples and asks nobody', async () => {
  expect(await loadEvents('')).toEqual({
    events: sampleEvents,
    source: 'sample',
  });
  expect(fetchMock).not.toHaveBeenCalled();
});

test('with an address asks the API for published events', async () => {
  fetchMock.mockResolvedValue(answer({ items: sampleEvents }));

  const screen = await loadEvents('https://api.example.com');

  expect(screen.source).toBe('api');
  expect(fetchMock.mock.calls[0][0].url).toBe(
    'https://api.example.com/events?status=published&sort=startsAt',
  );
});

test('an error of the API is an error, not an empty list', async () => {
  fetchMock.mockResolvedValue(answer({ code: 'TOO_MANY_REQUESTS' }, 429));

  await expect(loadEvents('https://api.example.com')).rejects.toThrow(
    'API: 429',
  );
});
