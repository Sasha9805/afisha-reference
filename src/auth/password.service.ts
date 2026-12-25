import { Injectable } from '@nestjs/common';
import { hash, verify } from 'argon2';

@Injectable()
export class PasswordService {
  hash(password: string): Promise<string> {
    return hash(password); // argon2id, a random salt and the settings are inside
  }

  async verify(passwordHash: string, password: string): Promise<boolean> {
    // users from the time before passwords have '!' here: nobody can log in
    if (!passwordHash.startsWith('$argon2')) return false;
    return verify(passwordHash, password);
  }
}
