export interface NotificationsOptions {
  from: string;
  outbox?: string; // a folder; without it letters go to the log
  delayMs?: number;
  worker?: boolean; // false: only put jobs into the queue, do not take them
}
