// Two small files lie next to index.html and are read when the page opens.
// They are not inside the bundle, so they can be changed without a new build

export interface AppConfig {
  /** Empty: there is no API, show the examples */
  apiUrl: string;
}

export interface Build {
  commit: string;
}

export const readConfig = () => readJson<AppConfig>('config.json');
export const readBuild = () => readJson<Build>('build.json');

async function readJson<T>(name: string): Promise<T> {
  // no-cache: ask the server every time if the file has changed
  const response = await fetch(import.meta.env.BASE_URL + name, {
    cache: 'no-cache',
  });
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return (await response.json()) as T;
}
