import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from './App';
import { sampleEvents } from './sample-events';

test('shows every event and a short stamp of the build', () => {
  const html = renderToStaticMarkup(
    <App events={sampleEvents} source="sample" build="0123456789abcdef" />,
  );

  expect(html.match(/<li>/g)).toHaveLength(sampleEvents.length);
  expect(html).toContain('RN meetup');
  expect(html).toContain('Примеры');
  expect(html).toContain('сборка: 0123456<');
});
