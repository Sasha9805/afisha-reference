import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { type Letter, Mailer } from './mailer.js';

// Real letters. No keys here: the SDK takes the role of the task.
// SES does not know our `key`: if the answer is lost on the way, the queue sends the letter again.
// A person can get two; no letter at all would be worse
export class SesMailer extends Mailer {
  private readonly ses = new SESv2Client({
    maxAttempts: 1, // the queue tries again by itself, with longer and longer pauses
    requestHandler: {
      connectionTimeout: 2000,
      requestTimeout: 10_000,
      throwOnRequestTimeout: true,
    },
  });

  constructor(private readonly from: string) {
    super();
  }

  async send({ to, subject, text }: Letter): Promise<void> {
    await this.ses.send(
      new SendEmailCommand({
        FromEmailAddress: this.from,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: 'UTF-8' },
            Body: { Text: { Data: text, Charset: 'UTF-8' } },
          },
        },
      }),
    );
  }
}
