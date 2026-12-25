export interface NotificationsOptions {
  from: string;
  ses?: boolean; // real letters through Amazon SES
  outbox?: string; // a folder; without it letters go to the log
  delayMs?: number;
  remote?: boolean; // the letters are sent by another application
  worker?: boolean; // false: only put jobs into the queue, do not take them
}
