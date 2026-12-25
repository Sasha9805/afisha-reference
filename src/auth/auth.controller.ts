import { Body, Controller, Post, SerializeOptions } from '@nestjs/common';
import { PRIVATE } from '../users/entities/user.entity.js';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @SerializeOptions({ groups: [PRIVATE] })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }
}
