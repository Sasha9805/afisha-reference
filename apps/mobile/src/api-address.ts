// The address of the API is not in the application. An installed build lives for years, and the API moves:
// in our cloud it gets a new address after every `make up`. The site does not move, so the build knows only
// the site and asks it at every start. The web page reads the same file
export async function readApiUrl(siteUrl: string): Promise<string> {
  if (!siteUrl) return ''; // a local build: the examples

  const response = await fetch(`${siteUrl}/config.json`, {
    headers: { 'Cache-Control': 'no-cache' }, // the phone must not keep the old address
  });
  // the cloud is switched off: `make down` takes this file away
  if (!response.ok) throw new Error(`config.json: ${response.status}`);

  const { apiUrl } = (await response.json()) as { apiUrl?: unknown };
  if (typeof apiUrl !== 'string') throw new Error('config.json: no apiUrl');
  return apiUrl;
}
