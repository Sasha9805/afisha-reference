import { Module } from '@nestjs/common';
import { RegistrationsModule } from '../registrations/registrations.module.js';
import { SeatsGateway } from './seats.gateway.js';

@Module({
  imports: [RegistrationsModule],
  providers: [SeatsGateway],
})
export class SeatsModule {}
