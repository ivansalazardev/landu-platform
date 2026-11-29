import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ZodValidationPipe } from 'nestjs-zod';
import { HealthController } from './health/health.controller';
import { BriefingModule } from './modules/briefing/briefing.module';
import { IdentityModule } from './modules/identity/identity.module';
import { SupplyModule } from './modules/supply/supply.module';

@Module({
  imports: [IdentityModule, BriefingModule, SupplyModule],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
  ],
})
export class AppModule {}
