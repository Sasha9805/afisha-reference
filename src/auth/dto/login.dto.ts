import { IsEmail, IsString, MaxLength } from 'class-validator';
import { NormalizeEmail } from './normalize-email.decorator.js';

export class LoginDto {
  @NormalizeEmail()
  @IsEmail()
  email: string;

  // no minimum: the rules for new passwords are not a hint for strangers
  @IsString()
  @MaxLength(128)
  password: string;
}
