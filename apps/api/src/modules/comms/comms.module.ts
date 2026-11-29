import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { ProposalsModule } from '../proposals/proposals.module';
import { CommsController } from './comms.controller';
import { CommsService } from './comms.service';

@Module({
  imports: [IdentityModule, ProposalsModule],
  controllers: [CommsController],
  providers: [CommsService],
  exports: [CommsService],
})
export class CommsModule {}
