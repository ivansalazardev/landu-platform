import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ProviderOnboardingDtoSchema,
  SupplyMatchRequestDtoSchema,
} from '@landu/contracts';
import { SupplyService } from './supply.service';

@Controller('supply')
export class SupplyController {
  constructor(@Inject(SupplyService) private readonly supplyService: SupplyService) {}

  @Post('founding-partners')
  applyFoundingPartner(@Body() body: unknown) {
    const parsed = ProviderOnboardingDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const created = this.supplyService.applyFoundingPartner(parsed.data);
    return {
      organizationId: created.organizationId,
      legalName: created.legalName,
      status: 'pending_reference_audit',
      kybStatus: created.kybEscrowStatus,
    };
  }

  @Get('founding-partners')
  listProviders() {
    return this.supplyService.listProviders();
  }

  @Patch('founding-partners/:orgId/audit')
  auditProvider(
    @Param('orgId') orgId: string,
    @Body()
    body: {
      kybEscrowStatus?: 'pending' | 'verified' | 'rejected';
      rcInsuranceVerified?: boolean;
      rcPolicyLimitEur?: number;
      referenceAuditScoreMax20?: number;
      quarterlyCapacitySlots?: number;
      consecutiveLosses?: number;
    },
  ) {
    return this.supplyService.auditProvider(orgId, body);
  }

  @Post('match')
  matchProviders(@Body() body: unknown) {
    const parsed = SupplyMatchRequestDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.supplyService.matchProviders(parsed.data);
  }
}
