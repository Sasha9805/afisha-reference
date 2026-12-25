// node scenario.mjs <url>: a person signs up for an event and gets a letter.
// It writes to the database, so it is only for smoke.sh, never for a live server
import { execFileSync } from 'node:child_process';

const url = process.argv[2];
const compose = (...args) =>
  execFileSync('docker', ['compose', ...args], { encoding: 'utf8' });

async function call(method, path, { token, ...body } = {}) {
  const response = await fetch(url + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text}`);
  console.log(`${method} ${path}: ${response.status}`);
  return text ? JSON.parse(text) : undefined;
}

async function user(name) {
  const who = { email: `${name}@example.com`, password: 'only-for-this-run' };
  await call('POST', '/auth/register', { ...who, name });
  // nobody can make the first organizer through the API: it is done in the database
  if (name === 'olga') {
    const sql = `UPDATE users SET role = 'organizer' WHERE email = '${who.email}'`;
    compose('exec', '-T', 'postgres', 'psql', '-U', 'afisha', '-c', sql);
  }
  return (await call('POST', '/auth/login', who)).accessToken;
}

const organizer = await user('olga');
const guest = await user('igor');
const event = await call('POST', '/events', {
  token: organizer,
  title: 'Smoke evening',
  description: 'One seat',
  startsAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
  capacity: 1,
});
await call('POST', `/events/${event.id}/publish`, { token: organizer });
await call('POST', `/events/${event.id}/registrations`, { token: guest });

// the API puts a job into Redis, the worker takes it: the letter is in the log of the worker
for (let second = 0; ; second++) {
  if (compose('logs', 'worker').includes('Letter to igor@example.com')) break;
  if (second === 15) throw new Error('the worker has sent no letter');
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
console.log('worker: the letter is sent');
