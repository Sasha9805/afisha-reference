import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import type { Letter } from '../notifications/mailer.js';

// All that the two applications know about each other.
// A request: «do it and tell me how it went»
export const SEND_LETTER = 'letters.send';

export class SendLetter implements Letter {
  @IsString()
  @IsNotEmpty()
  key: string;

  @IsEmail()
  to: string;

  @IsString()
  subject: string;

  @IsString()
  text: string;
}

// An event: «it has happened», nobody answers
export const SOMEBODY_SIGNED_UP = 'registration.created';

export interface SomebodySignedUp {
  eventId: number;
  userId: number;
}

// what comes back instead of an answer
export interface NotifierError {
  errorCode: string;
  message: string;
}
