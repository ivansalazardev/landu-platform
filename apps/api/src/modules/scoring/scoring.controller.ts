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
import { ScoringOverrideDtoSchema } from '@landu/contracts';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Roles } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ScoringService } from './scoring.service';

@Controller('scoring')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ScoringController {
  constructor(@Inject(ScoringService) private readonly scoringService: ScoringService) {}

  @Post(':challengeId/evaluate')
  @Roles('landu_admin', 'landu_mediator')
  evaluate(@Param('challengeId') challengeId: string) {
    return this.scoringService.evaluateChallengeTop3(challengeId);
  }

  @Get(':challengeId/top3')
  getTop3(@Param('challengeId') challengeId: string) {
    return this.scoringService.getTop3(challengeId);
  }

  @Post(':challengeId/override')
  @Roles('landu_admin', 'landu_mediator')
  override(@Param('challengeId') challengeId: string, @Body() body: unknown) {
    const parsed = ScoringOverrideDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.scoringService.applyHitlOverride(challengeId, parsed.data);
  }

  @Get(':challengeId/feedback')
  getFeedback(@Param('challengeId') challengeId: string) {
    return this.scoringService.getFeedbackReports(challengeId);
  }
}
