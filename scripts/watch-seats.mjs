// node scripts/watch-seats.mjs [event id]: a client that watches free seats
import { io } from 'socket.io-client';

const eventId = Number(process.argv[2] ?? 1);
// the server and the namespace; not a path of the API
const socket = io(`${process.env.API ?? 'http://127.0.0.1:3000'}/seats`, {
  transports: ['websocket'],
});
const log = (...args) => console.log(new Date().toISOString().slice(11, 23), ...args);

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
socket.on('exception', (error) => log('exception', error));
socket.on('disconnect', (reason) => log('disconnected:', reason));
socket.on('connect_error', (error) => log('connect_error:', error.message, error.data ?? ''));
