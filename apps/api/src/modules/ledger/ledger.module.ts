import { Module } from '@nestjs/common';
import { ProductionMangopayVibanAdapter } from './adapters/mangopay.adapter';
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
    {
      provide: 'MANGOPAY_ESCROW_ADAPTER',
      useFactory: () => new ProductionMangopayVibanAdapter(),
    },
    LedgerService,
  ],
  exports: [ESCROW_ADAPTER, 'MANGOPAY_ESCROW_ADAPTER', LedgerService],
})
export class LedgerModule {}
