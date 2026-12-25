import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  const passwords = new PasswordService();

  it('knows the right password from a wrong one', async () => {
    const hash = await passwords.hash('correct horse');
    expect(await passwords.verify(hash, 'correct horse')).toBe(true);
    expect(await passwords.verify(hash, 'wrong horse')).toBe(false);
  });

  it('says no, and does not throw, when there is no hash', async () => {
    expect(await passwords.verify(undefined, 'anything')).toBe(false);
    expect(await passwords.verify('!', '!')).toBe(false);
  });
});
