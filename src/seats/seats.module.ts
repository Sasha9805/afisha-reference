import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { RegistrationsModule } from '../registrations/registrations.module.js';
import { SeatsGateway } from './seats.gateway.js';

@Module({
  imports: [AuthModule, RegistrationsModule],
  providers: [SeatsGateway],
})
export class SeatsModule {}
