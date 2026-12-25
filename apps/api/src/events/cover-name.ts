import { randomUUID } from 'node:crypto';

// the name is ours: the name from the client may be `../../main.js`
export function coverName(file: Express.Multer.File): string {
  return `${randomUUID()}.${file.mimetype.replace('image/', '')}`;
}
