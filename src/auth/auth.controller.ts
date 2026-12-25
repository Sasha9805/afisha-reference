import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PRIVATE } from '../users/entities/user.entity.js';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth-user.js';
import { CurrentUser } from './current-user.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshDto } from './dto/refresh.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { Public } from './public.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 30 } }) // argon2 is expensive
  @Post('register')
  @SerializeOptions({ groups: [PRIVATE] })
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Public()
  @Throttle({ default: { limit: 30 } }) // argon2 is expensive
  @Post('login')
  @HttpCode(HttpStatus.OK) // nothing is created
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  // public: the access token has usually expired by this moment
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() { refreshToken }: RefreshDto) {
    return this.authService.refresh(refreshToken);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Body() { refreshToken }: RefreshDto) {
    return this.authService.logout(refreshToken);
  }

  // all devices; this one needs an access token
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  logoutEverywhere(@CurrentUser() user: AuthUser) {
    return this.authService.logoutEverywhere(user.id);
  }
}
