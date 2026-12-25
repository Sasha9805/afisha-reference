import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  SerializeOptions,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { PRIVATE } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // above ':id', otherwise «me» would be taken for an id
  @Get('me')
  @SerializeOptions({ groups: [PRIVATE] })
  me(@CurrentUser() user: AuthUser) {
    return this.usersService.findOne(user.id);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number) {
    return this.usersService.findProfile(id);
  }

  @Patch(':id/role')
  @Roles(['admin'])
  @SerializeOptions({ groups: [PRIVATE] })
  setRole(
    @Param('id', ParseIdPipe) id: number,
    @Body() { role }: UpdateRoleDto,
  ) {
    return this.usersService.setRole(id, role);
  }
}
