import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { OnModuleInit } from '@nestjs/common';
import { coverName } from './cover-name.js';
import { CoversStorage } from './covers.storage.js';

// For one server with a disk of its own. A second copy of the API would not see these files
export class DiskCoversStorage extends CoversStorage implements OnModuleInit {
  constructor(private readonly folder: string) {
    super();
  }

  async onModuleInit(): Promise<void> {
    await mkdir(this.folder, { recursive: true });
  }

  async save(file: Express.Multer.File): Promise<string> {
    const name = coverName(file);
    await writeFile(join(this.folder, name), file.buffer);
    return name;
  }

  async remove(name: string): Promise<void> {
    await rm(join(this.folder, name), { force: true });
  }
}
