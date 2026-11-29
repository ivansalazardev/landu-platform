import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import { EscrowWebhookEventSchema, MilestoneActionDtoSchema } from '@landu/contracts';
import { LedgerService } from './ledger.service';

@Controller('ledger')
export class LedgerController {
  constructor(@Inject(LedgerService) private readonly ledgerService: LedgerService) {}

  @Post('webhooks/escrow')
  async handleEscrowWebhook(
    @Headers('x-landu-webhook-signature') signature: string | undefined,
    @Body() body: unknown,
  ) {
    const rawBody = JSON.stringify(body);
    this.ledgerService.verifyWebhookSignature(rawBody, signature);

    const parsed = EscrowWebhookEventSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.ledgerService.processEscrowWebhook(parsed.data);
  }

  @Post('milestones/init')
  initializeMilestones(
    @Body()
    body: {
      challengeId: string;
      proposalId: string;
      clientOrgId: string;
      providerOrgId: string;
      totalPriceCents: number;
      targetWeeks: number;
    },
  ) {
    return this.ledgerService.initializeProjectMilestones(body);
  }

  @Post('milestones/:milestoneId/transition')
  transitionMilestone(@Param('milestoneId') milestoneId: string, @Body() body: unknown) {
    const parsed = MilestoneActionDtoSchema.safeParse({
      ...(typeof body === 'object' && body !== null ? body : {}),
      milestoneId,
    });
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.ledgerService.transitionMilestone(parsed.data);
  }

  @Get('milestones/:challengeId')
  listMilestones(@Param('challengeId') challengeId: string) {
    return this.ledgerService.listMilestonesByChallenge(challengeId);
  }

  @Get('audit/trial-balance')
  getTrialBalance() {
    return this.ledgerService.getTrialBalance();
  }
}
