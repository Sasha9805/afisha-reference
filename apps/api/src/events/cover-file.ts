import {
  FileTypeValidator,
  ParseFilePipe,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface.js';

const MB = 1024 * 1024;

// multer stops reading as soon as the limit is passed: 413.
// Without `dest` or `storage` the file is kept in memory, in file.buffer
export const COVER_UPLOAD: MulterOptions = {
  limits: { fileSize: 2 * MB, files: 1 },
};

// for the document: a form with one file
export const COVER_BODY = {
  type: 'object',
  required: ['cover'],
  properties: { cover: { type: 'string', format: 'binary' } },
};

// looks at the first bytes of the file, not at what the client says about it.
// No SVG here: it is a document that can carry a script
export const coverFilePipe = new ParseFilePipe({
  validators: [
    new FileTypeValidator({
      fileType: /^image\/(jpeg|png|webp)$/,
      overrideMimeType: true, // file.mimetype is now the real one
    }),
  ],
  exceptionFactory: (message) =>
    new UnprocessableEntityException(message, { errorCode: 'COVER_NOT_IMAGE' }),
});
