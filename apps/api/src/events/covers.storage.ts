import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { uploadsConfig } from '../config/uploads.config.js';

// The only place that knows where the files are. For a cloud storage (S3)
// change this class
@Injectable()
export class CoversStorage implements OnModuleInit {
  constructor(
    @Inject(uploadsConfig.KEY)
    private readonly config: ConfigType<typeof uploadsConfig>,
  ) {}

  async onModuleInit(): Promise<void> {
    await mkdir(this.config.coversDir, { recursive: true });
  }

  // the name is ours: the name from the client may be `../../main.js`
  async save(file: Express.Multer.File): Promise<string> {
    const name = `${randomUUID()}.${file.mimetype.replace('image/', '')}`;
    await writeFile(join(this.config.coversDir, name), file.buffer);
    return name;
  }

  async remove(name: string): Promise<void> {
    await rm(join(this.config.coversDir, name), { force: true });
  }
}
