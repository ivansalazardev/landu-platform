import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { HealthController } from './health/health.controller';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { BriefingModule } from './modules/briefing/briefing.module';
import { CommsModule } from './modules/comms/comms.module';
import { ContractsModule } from './modules/contracts/contracts.module';
import { IdentityModule } from './modules/identity/identity.module';
import { LedgerModule } from './modules/ledger/ledger.module';
import { ProposalsModule } from './modules/proposals/proposals.module';
import { ScoringModule } from './modules/scoring/scoring.module';
import { SupplyModule } from './modules/supply/supply.module';
import { WorkflowsModule } from './modules/workflows/workflows.module';

@Module({
  imports: [
    IdentityModule,
    BriefingModule,
    SupplyModule,
    ProposalsModule,
    CommsModule,
    ScoringModule,
    LedgerModule,
    WorkflowsModule,
    ContractsModule,
    AnalyticsModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
  ],
})
export class AppModule {}
