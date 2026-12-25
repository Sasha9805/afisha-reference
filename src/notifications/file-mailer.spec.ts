import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FileMailer } from './file-mailer.js';

describe('FileMailer', () => {
  let outbox: string;
  const letter = { key: 'k-1', to: 'a@example.com', subject: 'Hi', text: '…' };

  beforeEach(async () => {
    outbox = await mkdtemp(join(tmpdir(), 'outbox-'));
  });

  afterEach(() => rm(outbox, { recursive: true, force: true }));

  it('sends a letter with the same key once', async () => {
    const mailer = new FileMailer('Afisha', outbox);
    await mailer.send(letter);
    await mailer.send(letter);
    await mailer.send({ ...letter, key: 'k-2' });
    expect(await readdir(outbox)).toEqual(['k-1.txt', 'k-2.txt']);
  });

  it('fails if the mail server is down', async () => {
    const mailer = new FileMailer('Afisha', join(outbox, 'nothing'));
    await expect(mailer.send(letter)).rejects.toThrow('ENOENT');
  });
});
