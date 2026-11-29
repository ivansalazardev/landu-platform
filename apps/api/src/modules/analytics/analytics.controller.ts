import { BadRequestException, Controller, Get, Inject, Query } from '@nestjs/common';
import { BenchmarkQueryDtoSchema } from '@landu/contracts';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(
    @Inject(AnalyticsService)
    private readonly analyticsService: AnalyticsService,
  ) {}

  @Get('benchmark')
  getBenchmark(
    @Query('erpSystem') erpSystem?: string,
    @Query('processType') processType?: string,
    @Query('apiConfirmed') apiConfirmed?: string,
    @Query('targetWeeks') targetWeeks?: string,
  ) {
    const normalized = {
      erpSystem: erpSystem && erpSystem.trim().length >= 2 ? erpSystem : 'SAP Business One',
      processType: processType ?? 'erp_api_integration',
      apiConfirmed:
        apiConfirmed === undefined ? true : apiConfirmed !== 'false' && apiConfirmed !== '0',
      targetWeeks: targetWeeks ? Number.parseInt(targetWeeks, 10) : 8,
    };

    const parsed = BenchmarkQueryDtoSchema.safeParse(normalized);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Invalid benchmark query parameters',
        issues: parsed.error.issues,
      });
    }

    return this.analyticsService.getBenchmark(parsed.data);
  }

  @Get('ers-summary')
  getErsSummary() {
    return this.analyticsService.getErsSummary();
  }

  @Get('views')
  getSqlViews() {
    return this.analyticsService.getSqlViewsMetadata();
  }
}
