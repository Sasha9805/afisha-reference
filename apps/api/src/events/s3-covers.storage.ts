import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { coverName } from './cover-name.js';
import { CoversStorage } from './covers.storage.js';

// All copies of the API see the same bucket. There are no keys here and there must not be:
// the SDK asks ECS for the role of the task by itself and gets new keys every few hours
export class S3CoversStorage extends CoversStorage {
  private readonly s3 = new S3Client({
    // without limits a silent network would hold the request of a person. Three tries, as by default
    requestHandler: {
      connectionTimeout: 2000,
      requestTimeout: 10_000,
      throwOnRequestTimeout: true,
    },
  });

  constructor(private readonly bucket: string) {
    super();
  }

  async save(file: Express.Multer.File): Promise<string> {
    const name = coverName(file);
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: `covers/${name}`,
        Body: file.buffer,
        ContentType: file.mimetype, // S3 gives it back as it is; without it a browser downloads the file
        // a new cover has a new name, so a copy may be kept for ever
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
    return name;
  }

  async remove(name: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: `covers/${name}` }),
    );
  }
}
