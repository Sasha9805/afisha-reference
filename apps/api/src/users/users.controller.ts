import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  SerializeOptions,
  Version,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { Deprecated } from '../common/deprecated.decorator.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { ApiErrors } from '../openapi/api-errors.decorator.js';
import {
  MeResponse,
  ProfileResponse,
  ProfileV2Response,
} from './dto/users.response.js';
import { PRIVATE } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // above ':id', otherwise «me» would be taken for an id
  @Get('me')
  @SerializeOptions({ groups: [PRIVATE] })
  me(@CurrentUser() user: AuthUser): Promise<MeResponse> {
    return this.usersService.findOne(user.id);
  }

  @Public()
  @Get(':id')
  @Deprecated({
    since: '2026-12-25',
    sunset: '2027-07-01',
    use: '/v2/users/{id}',
  })
  @ApiErrors({ 404: ['USER_NOT_FOUND'] })
  findOne(@Param('id', ParseIdPipe) id: number): Promise<ProfileResponse> {
    return this.usersService.findProfile(id);
  }

  @Public()
  @Version('2')
  @Get(':id')
  @ApiErrors({ 404: ['USER_NOT_FOUND'] })
  findOneV2(@Param('id', ParseIdPipe) id: number): Promise<ProfileV2Response> {
    return this.usersService.findProfileV2(id);
  }

  @Patch(':id/role')
  @Roles(['admin'])
  @ApiErrors({ 403: ['ROLE_NOT_ALLOWED'], 404: ['USER_NOT_FOUND'] })
  @SerializeOptions({ groups: [PRIVATE] })
  setRole(
    @Param('id', ParseIdPipe) id: number,
    @Body() { role }: UpdateRoleDto,
  ): Promise<MeResponse> {
    return this.usersService.setRole(id, role);
  }
}
