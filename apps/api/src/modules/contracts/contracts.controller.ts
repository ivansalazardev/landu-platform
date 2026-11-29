import { BadRequestException, Body, Controller, Get, Inject, Post } from '@nestjs/common';
import { SignSowContractDtoSchema } from '@landu/contracts';
import { ContractsService } from './contracts.service';

@Controller('contracts')
export class ContractsController {
  constructor(@Inject(ContractsService) private readonly contractsService: ContractsService) {}

  @Post('sow/envelope')
  createEnvelope(
    @Body()
    body: {
      challengeId: string;
      winningProposalId: string;
      clientOrgId: string;
      providerOrgId: string;
      totalPriceCents: number;
      targetWeeks: number;
    },
  ) {
    return this.contractsService.createSowEnvelope(body);
  }

  @Post('sow/sign')
  async signSow(@Body() body: unknown) {
    const parsed = SignSowContractDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const result = await this.contractsService.signContract(parsed.data);
    return {
      contractId: result.contract.id,
      status: result.contract.status,
      pdfSha256: result.contract.pdfSha256,
      sepaVirtualIban: result.sepaVirtualIban,
    };
  }

  @Post('eidas/webhook')
  handleEidasWebhook(@Body() body: { envelopeId: string }) {
    if (!body?.envelopeId) {
      throw new BadRequestException('envelopeId is required');
    }
    return this.contractsService.handleEidasCompletedWebhook(body.envelopeId);
  }

  @Post('invoices/commission')
  issueCommissionInvoice(
    @Body()
    body: {
      milestoneId: string;
      providerOrgId: string;
      milestoneAmountCents: number;
    },
  ) {
    return this.contractsService.issueVerifactuCommissionInvoice(body);
  }

  @Get('invoices')
  listInvoices() {
    return this.contractsService.listInvoices();
  }
}
