import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  InviteProvidersDtoSchema,
  SubmitProposalDtoSchema,
  type AuthSessionUser,
} from '@landu/contracts';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentTenant, Roles } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ProposalsService } from './proposals.service';

@Controller('proposals')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProposalsController {
  constructor(@Inject(ProposalsService) private readonly proposalsService: ProposalsService) {}

  @Post('invitations')
  @Roles('landu_admin', 'landu_mediator', 'buyer_admin')
  inviteProviders(@Body() body: unknown) {
    const parsed = InviteProvidersDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.proposalsService.inviteProviders(parsed.data);
  }

  @Get('invitations/:challengeId')
  listInvitations(@Param('challengeId') challengeId: string) {
    return this.proposalsService.getInvitationsForChallenge(challengeId);
  }

  @Post()
  @Roles('provider_owner', 'provider_tech', 'landu_admin')
  submitProposal(@CurrentTenant() actor: AuthSessionUser, @Body() body: unknown) {
    const parsed = SubmitProposalDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const created = this.proposalsService.submitProposal(actor, parsed.data);
    return {
      proposalId: created.id,
      impliedHourlyRateEur: created.impliedHourlyRateEur,
      parityWarning: created.parityWarning,
      submittedAt: created.submittedAt,
    };
  }

  @Get('challenge/:challengeId')
  listProposals(@Param('challengeId') challengeId: string) {
    return this.proposalsService.listProposalsForChallenge(challengeId);
  }
}
