export interface Letter {
  // the same key is the same letter: sending it again does nothing
  key: string;
  to: string;
  subject: string;
  text: string;
}

// what the rest of the code knows about sending. The real sender is chosen
// by NotificationsModule: a log, a folder, another application, or Amazon SES
export abstract class Mailer {
  abstract send(letter: Letter): Promise<void>;
}
