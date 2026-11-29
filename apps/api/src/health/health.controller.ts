import { Controller, Get } from '@nestjs/common';
import { getEnv } from '../config/env';

@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    const env = getEnv();
    return {
      status: 'ok' as const,
      service: 'landu-api',
      region: env.DATA_RESIDENCY_REGION,
      escrowProvider: env.ESCROW_PROVIDER,
      timestamp: new Date().toISOString(),
    };
  }
}
