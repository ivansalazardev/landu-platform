import { Module } from '@nestjs/common';
import { LlmGatewayService } from '../../infrastructure/llm/llm-gateway.service';
import { BriefingController } from './briefing.controller';
import { BriefingService } from './briefing.service';

@Module({
  controllers: [BriefingController],
  providers: [LlmGatewayService, BriefingService],
  exports: [LlmGatewayService, BriefingService],
})
export class BriefingModule {}
