import type { Screen } from './events';

const date = new Intl.DateTimeFormat('ru', {
  dateStyle: 'long',
  timeStyle: 'short',
});

// no state and no requests here: the test renders it without a browser
export function App({ events, source, build }: Screen & { build: string }) {
  return (
    <main>
      <h1>Афиша</h1>
      <p>
        {source === 'api'
          ? 'События из API'
          : 'Примеры: адрес API в config.json пуст'}
      </p>
      <ul>
        {events.map((event) => (
          <li key={event.id}>
            <strong>{event.title}</strong>
            <br />
            <time dateTime={event.startsAt}>
              {date.format(new Date(event.startsAt))}
            </time>
            {`, мест: ${event.capacity}`}
          </li>
        ))}
      </ul>
      <footer>{`сборка: ${build.slice(0, 7)}`}</footer>
    </main>
  );
}
