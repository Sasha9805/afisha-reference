import createClient from 'openapi-fetch';
import type { components, paths } from './api/schema';
import { sampleEvents } from './sample-events';

// only what the page shows: a field that disappears from the contract
// becomes an error of the type check here
export type EventCard = Pick<
  components['schemas']['EventResponse'],
  'id' | 'title' | 'startsAt' | 'capacity'
>;

export interface Screen {
  events: EventCard[];
  source: 'api' | 'sample';
}

export async function loadEvents(apiUrl: string): Promise<Screen> {
  if (!apiUrl) return { events: sampleEvents, source: 'sample' };

  const client = createClient<paths>({ baseUrl: apiUrl });
  const { data, response } = await client.GET('/events', {
    params: { query: { status: 'published', sort: 'startsAt' } },
  });
  if (!data) throw new Error(`API: ${response.status}`);
  return { events: data.items, source: 'api' };
}
