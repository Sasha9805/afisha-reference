// node scripts/last-seat.mjs — ten users want the only seat at the same moment,
// five rounds, each with its own event
const API = process.env.API ?? 'http://127.0.0.1:3000';
const PEOPLE = 10;
const ROUNDS = 5;

async function call(method, path, { userId, body } = {}) {
  const response = await fetch(API + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(userId && { 'x-user-id': String(userId) }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

const run = Date.now();
const users = [];
for (let i = 1; i <= PEOPLE; i++) {
  const { body } = await call('POST', '/auth/register', {
    body: {
      email: `guest-${run}-${i}@example.com`,
      name: `Guest ${i}`,
      password: 'afisha-demo',
    },
  });
  users.push(body.id);
}

// open all connections of the pool now: a new connection is slow, and the first
// request would finish before the others begin
await Promise.all(users.map((id) => call('GET', `/users/${id}`)));

let overbooked = 0;
for (let round = 1; round <= ROUNDS; round++) {
  const { body: event } = await call('POST', '/events', {
    userId: users[0],
    body: {
      title: 'One seat only',
      description: 'A private lesson',
      startsAt: new Date(run + 30 * 24 * 60 * 60 * 1000),
      capacity: 1,
    },
  });
  await call('POST', `/events/${event.id}/publish`);

  const answers = await Promise.all(
    users.map((userId) =>
      call('POST', `/events/${event.id}/registrations`, { userId }),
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
