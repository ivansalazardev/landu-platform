import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { SupplyModule } from '../supply/supply.module';
import { ProposalsController } from './proposals.controller';
import { ProposalsService } from './proposals.service';

@Module({
  imports: [IdentityModule, SupplyModule],
  controllers: [ProposalsController],
  providers: [ProposalsService],
  exports: [ProposalsService],
})
export class ProposalsModule {}
