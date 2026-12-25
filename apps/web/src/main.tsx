import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { readBuild, readConfig } from './config';
import { loadEvents } from './events';
import './index.css';

const root = createRoot(document.getElementById('root')!);
root.render(<p>Загружаем события…</p>);

async function start() {
  const [config, build] = await Promise.all([readConfig(), readBuild()]);
  const screen = await loadEvents(config.apiUrl);
  root.render(
    <StrictMode>
      <App {...screen} build={build.commit} />
    </StrictMode>,
  );
}

start().catch((error: unknown) => {
  root.render(<p role="alert">Не получилось: {String(error)}</p>);
});
