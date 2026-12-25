import { afterEach, expect, test, vi } from 'vitest';
import { loadEvents } from './events';
import { sampleEvents } from './sample-events';

const fetchMock = vi.fn<(request: Request) => Promise<Response>>();
vi.stubGlobal('fetch', fetchMock);
afterEach(() => fetchMock.mockReset());

test('without an address shows the examples and asks nobody', async () => {
  expect(await loadEvents('')).toEqual({
    events: sampleEvents,
    source: 'sample',
  });
  expect(fetchMock).not.toHaveBeenCalled();
});

test('with an address asks the API for published events', async () => {
  fetchMock.mockResolvedValue(Response.json({ items: sampleEvents }));

  const screen = await loadEvents('https://api.example.com');

  expect(screen.source).toBe('api');
  expect(fetchMock.mock.calls[0][0].url).toBe(
    'https://api.example.com/events?status=published&sort=startsAt',
  );
});

test('an error of the API is an error, not an empty list', async () => {
  fetchMock.mockResolvedValue(
    Response.json({ code: 'TOO_MANY_REQUESTS' }, { status: 429 }),
  );

  await expect(loadEvents('https://api.example.com')).rejects.toThrow(
    'API: 429',
  );
});
