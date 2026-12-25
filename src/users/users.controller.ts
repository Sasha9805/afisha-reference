import { Controller, Get, Param } from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number) {
    return this.usersService.findProfile(id);
  }
}
