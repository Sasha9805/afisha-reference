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
import { ApiErrors } from '../openapi/api-errors.decorator.js';
import { MeResponse } from '../users/dto/users.response.js';
import { TokensResponse } from './dto/tokens.response.js';
import { Public } from './public.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 30 } }) // argon2 is expensive
  @Post('register')
  @ApiErrors({ 409: ['EMAIL_TAKEN'] })
  @SerializeOptions({ groups: [PRIVATE] })
  register(@Body() registerDto: RegisterDto): Promise<MeResponse> {
    return this.authService.register(registerDto);
  }

  @Public()
  @Throttle({ default: { limit: 30 } }) // argon2 is expensive
  @Post('login')
  @ApiErrors({ 401: ['WRONG_CREDENTIALS'] })
  @HttpCode(HttpStatus.OK) // nothing is created
  login(@Body() loginDto: LoginDto): Promise<TokensResponse> {
    return this.authService.login(loginDto);
  }

  // public: the access token has usually expired by this moment
  @Public()
  @Post('refresh')
  @ApiErrors({ 401: ['SESSION_ENDED'] })
  @HttpCode(HttpStatus.OK)
  refresh(@Body() { refreshToken }: RefreshDto): Promise<TokensResponse> {
    return this.authService.refresh(refreshToken);
  }

  @Public()
  @Post('logout')
  @ApiErrors({ 401: ['SESSION_ENDED'] })
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Body() { refreshToken }: RefreshDto): Promise<void> {
    return this.authService.logout(refreshToken);
  }

  // all devices; this one needs an access token
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  logoutEverywhere(@CurrentUser() user: AuthUser): Promise<void> {
    return this.authService.logoutEverywhere(user.id);
  }
}
