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
import { QaAnswerDtoSchema, QaQuestionDtoSchema, type AuthSessionUser } from '@landu/contracts';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentTenant, Roles } from '../../common/guards/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CommsService } from './comms.service';

@Controller('comms')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CommsController {
  constructor(@Inject(CommsService) private readonly commsService: CommsService) {}

  @Post('qa')
  @Roles('provider_owner', 'provider_tech', 'landu_admin', 'landu_mediator')
  postQuestion(@CurrentTenant() actor: AuthSessionUser, @Body() body: unknown) {
    const parsed = QaQuestionDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const created = this.commsService.askQuestion(actor, parsed.data);
    return {
      id: created.id,
      askedByAnonymousLabel: created.askedByAnonymousLabel,
      bodySanitized: created.questionSanitized,
      dlpFlagged: created.questionDlpFlagged,
      broadcastToAllInvited: created.broadcastToAllInvited,
    };
  }

  @Post('qa/:threadId/answer')
  @Roles('buyer_admin', 'buyer_approver', 'landu_admin', 'landu_mediator')
  postAnswer(@Param('threadId') threadId: string, @Body() body: unknown) {
    const parsed = QaAnswerDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.commsService.answerQuestion(threadId, parsed.data);
  }

  @Get('qa/:challengeId')
  listThreads(@CurrentTenant() actor: AuthSessionUser, @Param('challengeId') challengeId: string) {
    return this.commsService.listThreadsForChallenge(actor, challengeId);
  }
}
