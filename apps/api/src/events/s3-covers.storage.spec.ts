import { startFakeAws } from '../../test/support/fake-aws.js';
import { S3CoversStorage } from './s3-covers.storage.js';

describe('S3CoversStorage', () => {
  const file = {
    originalname: '../../main.js',
    mimetype: 'image/png',
    buffer: Buffer.from('a picture'),
  } as Express.Multer.File;

  it('puts the picture under a new name, with its type, and deletes it', async () => {
    const aws = await startFakeAws();
    const storage = new S3CoversStorage('covers-bucket');
    const name = await storage.save(file);
    await storage.remove(name);
    aws.stop();

    expect(name).toMatch(/^[\w-]{36}\.png$/);
    const [put, remove] = aws.asked;
    expect(put.method).toBe('PUT');
    expect(put.url).toMatch(`/covers-bucket/covers/${name}`);
    expect(put.headers['content-type']).toBe('image/png');
    expect(put.headers['cache-control']).toContain('immutable');
    expect(put.body).toEqual(file.buffer);
    expect(remove.method).toBe('DELETE');
    expect(remove.url).toMatch(`/covers-bucket/covers/${name}`);
  });

  it('fails if S3 has refused: there must be no name without a picture', async () => {
    const aws = await startFakeAws(403);
    const storage = new S3CoversStorage('covers-bucket');
    await expect(storage.save(file)).rejects.toThrow();
    aws.stop();
    expect(aws.asked).toHaveLength(1); // 403 is an answer, not an accident: no more tries
  });
});
