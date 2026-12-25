import { IsEmail, IsString, Length } from 'class-validator';
import { NormalizeEmail } from './normalize-email.decorator.js';

export class RegisterDto {
  @NormalizeEmail()
  @IsEmail()
  email: string;

  @IsString()
  @Length(2, 80)
  name: string;

  // the upper limit saves the server from hashing a megabyte
  @IsString()
  @Length(8, 128)
  password: string;
}
