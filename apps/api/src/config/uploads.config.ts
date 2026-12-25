import { resolve } from 'node:path';
import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const uploadsConfig = registerAs('uploads', () => {
  const env = validateEnv(process.env);
  return {
    coversDir: resolve(env.UPLOADS_DIR, 'covers'),
    bucket: env.COVERS_BUCKET, // empty: the disk
    coversUrl: env.COVERS_URL,
  };
});
