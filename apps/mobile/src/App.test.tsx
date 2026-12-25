import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { App } from './App';
import { sampleEvents } from './sample-events';

// the real provider draws nothing until the phone tells the size of its edges
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

test('shows every event and the stamp of the build', async () => {
  let app!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  const text = JSON.stringify(app.toJSON());

  for (const event of sampleEvents) expect(text).toContain(event.title);
  expect(text).toContain('Примеры');
  expect(text).toContain('версия local, сборка local');
  await ReactTestRenderer.act(async () => app.unmount());
});
