import { Module } from '@nestjs/common';
import { BriefingModule } from '../briefing/briefing.module';
import { IdentityModule } from '../identity/identity.module';
import { ProposalsModule } from '../proposals/proposals.module';
import { SupplyModule } from '../supply/supply.module';
import { ScoringController } from './scoring.controller';
import { ScoringService } from './scoring.service';

@Module({
  imports: [IdentityModule, BriefingModule, ProposalsModule, SupplyModule],
  controllers: [ScoringController],
  providers: [ScoringService],
  exports: [ScoringService],
})
export class ScoringModule {}
