import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { hash, verify } from 'argon2';

@Injectable()
export class PasswordService {
  // the hash of a password that nobody knows
  private readonly nobody = hash(randomUUID());

  hash(password: string): Promise<string> {
    return hash(password); // argon2id, a random salt and the settings are inside
  }

  // Without a real hash (no such user, or '!' from the time before passwords)
  // the answer is «no», but it takes the same time: a quick «no» would tell
  // that there is no such account
  async verify(
    passwordHash: string | undefined,
    password: string,
  ): Promise<boolean> {
    const isReal = passwordHash?.startsWith('$argon2') ?? false;
    const target = isReal ? passwordHash! : await this.nobody;
    const matches = await verify(target, password);
    return isReal && matches;
  }
}
