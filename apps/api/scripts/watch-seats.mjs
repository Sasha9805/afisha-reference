// node scripts/watch-seats.mjs [event id] [e-mail]
// A client that watches free seats: the same things a mobile app must do
import { io } from 'socket.io-client';

const API = process.env.API ?? 'http://127.0.0.1:3000';
const eventId = Number(process.argv[2] ?? 1);
const email = process.argv[3] ?? 'vera@example.com';
const log = (...args) =>
  console.log(new Date().toISOString().slice(11, 23), ...args);

async function post(path, body) {
  const response = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path}: ${await response.text()}`);
  return response.json();
}
let tokens = await post('/auth/login', { email, password: 'afisha-demo' });
const refresh = async () => {
  tokens = await post('/auth/refresh', { refreshToken: tokens.refreshToken });
  log('new tokens');
};

const socket = io(`${API}/seats`, {
  transports: ['websocket'],
  // a function, not an object: it is called at every connection, so after a
  // reconnection the newest token goes
  auth: (send) => send({ token: tokens.accessToken }),
});

// also after every reconnection: the server has forgotten the rooms by then
socket.on('connect', async () => {
  log('connected');
  try {
    const answer = await socket.timeout(3000).emitWithAck('watch', { eventId });
    if (answer.error) log('refused', answer.error);
    else log('now', answer);
  } catch (error) {
    log('no answer to «watch»:', error.message);
  }
});
socket.on('seats', (seats) => log('changed', seats));
socket.on('closed', (event) => log('closed', event));
socket.on('my-registration', (mine) => log('mine', mine));

// a lost network: socket.io connects again by itself.
// The server has said goodbye (the token is over): it does not, we must
socket.on('disconnect', async (reason) => {
  log('disconnected:', reason);
  if (reason !== 'io server disconnect') return;
  await refresh();
  socket.connect();
});
socket.on('connect_error', async (error) => {
  log('connect_error:', error.message, error.data ?? '');
  if (error.data?.errorCode !== 'TOKEN_EXPIRED') return;
  await refresh();
  socket.connect();
});
