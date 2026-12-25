import { startFakeAws } from '../../test/support/fake-aws.js';
import { createMailer } from './create-mailer.js';
import { SesMailer } from './ses-mailer.js';

describe('SesMailer', () => {
  const letter = {
    key: 'k1',
    to: 'olga@example.com',
    subject: 'Вы записаны',
    text: 'RN meetup',
  };
  const mailer = () =>
    createMailer({ from: 'Afisha <me@example.com>', ses: true });

  it('asks SES to send the letter', async () => {
    const aws = await startFakeAws(200, '{"MessageId":"1"}');
    await mailer().send(letter);
    aws.stop();

    expect(mailer()).toBeInstanceOf(SesMailer);
    expect(aws.asked[0].url).toBe('/v2/email/outbound-emails');
    const body = JSON.parse(aws.asked[0].body.toString()) as unknown;
    expect(body).toMatchObject({
      FromEmailAddress: 'Afisha <me@example.com>',
      Destination: { ToAddresses: ['olga@example.com'] },
      Content: { Simple: { Subject: { Data: 'Вы записаны' } } },
    });
  });

  // the queue must know: a swallowed error is a letter that nobody will send again
  it('tells the queue about a refusal, and does not try again by itself', async () => {
    const aws = await startFakeAws(500, '{}');
    await expect(mailer().send(letter)).rejects.toThrow();
    aws.stop();
    expect(aws.asked).toHaveLength(1);
  });
});
