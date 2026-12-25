import type { INestMicroservice } from '@nestjs/common';
import {
  type ClientProxy,
  ClientProxyFactory,
  Transport,
} from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import { firstValueFrom } from 'rxjs';
import { Mailer } from '../notifications/mailer.js';
import { RemoteMailer } from '../notifications/remote-mailer.js';
import { NotifierModule } from './notifier.module.js';

// Both sides of the wire in one test: the client of the API, the real TCP,
// the notifier. Only the last step, the sending, is ours
describe('Notifier', () => {
  const tcp = {
    transport: Transport.TCP as const,
    options: { host: '127.0.0.1', port: 3901 },
  };
  const send = vi.fn();
  let notifier: INestMicroservice;
  let client: ClientProxy;
  let mailer: RemoteMailer;
  const letter = { key: 'k-1', to: 'a@example.com', subject: 'Hi', text: '…' };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [NotifierModule] })
      .overrideProvider(Mailer)
      .useValue({ send })
      .compile();
    notifier = module.createNestMicroservice(tcp);
    await notifier.listen();
    client = ClientProxyFactory.create(tcp);
    mailer = new RemoteMailer(client);
  });
  beforeEach(() => {
    // braces: Vitest calls a RETURNED function after the test, and a mock is one
    send.mockReset().mockResolvedValue(undefined);
  });
  afterAll(async () => {
    await client.close();
    await notifier.close();
  });

  it('sends a letter of another application', async () => {
    await mailer.send(letter);
    expect(send).toHaveBeenCalledExactlyOnceWith(letter);
  });

  it('tells about a failure with a code, as an Error', async () => {
    send.mockRejectedValue(new Error('ENOENT /secret/path'));
    await expect(mailer.send(letter)).rejects.toThrow(
      new Error('Notifier: MAIL_SERVER_DOWN - The mail server does not answer'),
    );
  });

  it('checks what comes from outside', async () => {
    await expect(mailer.send({ ...letter, to: 'nobody' })).rejects.toThrow(
      'VALIDATION_FAILED',
    );
    expect(send).not.toHaveBeenCalled();
  });

  it('answers something even to an unknown request', async () => {
    await expect(
      firstValueFrom(client.send('letters.delete', {})),
    ).rejects.toContain('no matching message handler');
  });
});
