import { Module } from '@nestjs/common';
import { ESCROW_ADAPTER, ProductionStripeConnectAdapter } from './escrow-adapter.token';
import { LedgerController } from './ledger.controller';
import { LedgerService } from './ledger.service';

@Module({
  controllers: [LedgerController],
  providers: [
    {
      provide: ESCROW_ADAPTER,
      useClass: ProductionStripeConnectAdapter,
    },
    LedgerService,
  ],
  exports: [ESCROW_ADAPTER, LedgerService],
})
export class LedgerModule {}
