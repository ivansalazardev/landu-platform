import { Module } from '@nestjs/common';
import { LedgerModule } from '../ledger/ledger.module';
import { ProposalsModule } from '../proposals/proposals.module';
import { WorkflowsController } from './workflows.controller';
import { WorkflowsService } from './workflows.service';

@Module({
  imports: [LedgerModule, ProposalsModule],
  controllers: [WorkflowsController],
  providers: [WorkflowsService],
  exports: [WorkflowsService],
})
export class WorkflowsModule {}
