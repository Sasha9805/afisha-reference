import { readApiUrl } from './api-address';

const site = 'https://web.example.com';
const fetchMock = jest.fn<Promise<Response>, [string]>();
beforeEach(() => {
  fetchMock.mockReset();
  jest.spyOn(globalThis, 'fetch').mockImplementation(fetchMock as typeof fetch);
});
afterEach(() => jest.restoreAllMocks());

const file = (text: string, status = 200) =>
  fetchMock.mockResolvedValueOnce(new Response(text, { status }));

test('the same build finds the API at its new address', async () => {
  file('{"apiUrl":"https://monday.example.com"}');
  expect(await readApiUrl(site)).toBe('https://monday.example.com');
  file('{"apiUrl":"https://tuesday.example.com"}');
  expect(await readApiUrl(site)).toBe('https://tuesday.example.com');
  expect(fetchMock.mock.calls[0][0]).toBe(`${site}/config.json`);
});

// S3 says 403, not 404, about a file that is not there
test('the cloud is switched off: an error, not the examples', async () => {
  file('<Error/>', 403);
  await expect(readApiUrl(site)).rejects.toThrow('config.json: 403');
});

test('a file about something else is an error', async () => {
  file('{}');
  await expect(readApiUrl(site)).rejects.toThrow('no apiUrl');
});

test('a build without a site asks nobody', async () => {
  expect(await readApiUrl('')).toBe('');
  expect(fetchMock).not.toHaveBeenCalled();
});
