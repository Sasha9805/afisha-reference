import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import {
  type NotifierError,
  SEND_LETTER,
} from '../notifier/notifier.contract.js';
import { type Letter, Mailer } from './mailer.js';

const LIMIT_MS = 3000;

// The third Mailer: another application sends the letter.
// Who calls send() does not notice the difference
export class RemoteMailer extends Mailer {
  constructor(private readonly notifier: ClientProxy) {
    super();
  }

  async send(letter: Letter): Promise<void> {
    // send() is an Observable: nothing leaves before the subscription.
    // Without a limit a silent service would hold us forever
    const answer = this.notifier
      .send<void, Letter>(SEND_LETTER, letter)
      .pipe(timeout(LIMIT_MS));
    try {
      await firstValueFrom(answer, { defaultValue: undefined });
    } catch (error) {
      throw toError(error);
    }
  }
}

// what the other side has thrown is a plain object here, not an Error
function toError(error: unknown): Error {
  if (error instanceof Error) return error; // no connection, no answer in time
  if (typeof error === 'string') return new Error(`Notifier: ${error}`); // from Nest
  const { errorCode, message } = error as NotifierError;
  return new Error(`Notifier: ${errorCode} - ${message}`);
}
