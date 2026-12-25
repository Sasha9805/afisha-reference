import { randomUUID } from 'node:crypto';
import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { instanceToPlain } from 'class-transformer';
import { EventChanged } from './event-changed.js';

const VERSION = 'events:version';
const HOUR_MS = 60 * 60 * 1000;

// Lists of events as a GUEST sees them. Never put here an answer that depends
// on who asks
@Injectable()
export class EventsCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  async remember<T extends object>(
    name: string,
    load: () => Promise<T>,
  ): Promise<T> {
    const version = (await this.cache.get<string>(VERSION)) ?? 'first';
    // wrap: take from the cache, or load and put. Parallel calls load once
    return this.cache.wrap(`events:${version}:${name}`, async () => {
      // Redis keeps JSON, a class does not survive it. So the private fields
      // are cut off here, before the answer leaves the process
      return instanceToPlain(await load()) as T;
    });
  }

  // Nobody knows all the keys, so they are not deleted: with a new version
  // nobody asks for the old ones, and they die by their TTL
  @OnEvent(EventChanged.event)
  async forget(): Promise<void> {
    // must live longer than the answers
    await this.cache.set(VERSION, randomUUID(), HOUR_MS);
  }
}
