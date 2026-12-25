// node scripts/last-seat.mjs — ten users want the only seat at the same moment,
// five rounds, each with its own event
const API = process.env.API ?? 'http://127.0.0.1:3000';
const PEOPLE = 10;
const ROUNDS = 5;

async function call(method, path, { token, body } = {}) {
  const response = await fetch(API + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

const run = Date.now();
const tokens = [];
for (let i = 1; i <= PEOPLE; i++) {
  const email = `guest-${run}-${i}@example.com`;
  const password = 'afisha-demo';
  await call('POST', '/auth/register', {
    body: { email, name: `Guest ${i}`, password },
  });
  const { body } = await call('POST', '/auth/login', {
    body: { email, password },
  });
  tokens.push(body.accessToken);
}

// only an organizer creates events; this one is from the seed
const { body: organizer } = await call('POST', '/auth/login', {
  body: { email: 'ann@example.com', password: 'afisha-demo' },
});

// open all connections of the pool now: a new connection is slow, and the first
// request would finish before the others begin
await Promise.all(tokens.map((token) => call('GET', '/users/me', { token })));

let overbooked = 0;
for (let round = 1; round <= ROUNDS; round++) {
  const { body: event } = await call('POST', '/events', {
    token: organizer.accessToken,
    body: {
      title: 'One seat only',
      description: 'A private lesson',
      startsAt: new Date(run + 30 * 24 * 60 * 60 * 1000),
      capacity: 1,
    },
  });
  await call('POST', `/events/${event.id}/publish`, {
    token: organizer.accessToken,
  });

  const answers = await Promise.all(
    tokens.map((token) =>
      call('POST', `/events/${event.id}/registrations`, { token }),
    ),
  );

  const summary = {};
  for (const { status, body } of answers) {
    const key = `${status} ${body.errorCode ?? 'registered'}`;
    summary[key] = (summary[key] ?? 0) + 1;
  }
  const { body: seats } = await call('GET', `/events/${event.id}/seats`);
  if (seats.taken > seats.capacity) overbooked++;
  console.log(`round ${round}:`, summary, `taken ${seats.taken} of 1`);
}
console.log(overbooked ? `OVERBOOKED in ${overbooked} rounds` : 'OK');
