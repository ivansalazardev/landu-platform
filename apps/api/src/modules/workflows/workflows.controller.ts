import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { LogLanduHoursDtoSchema } from '@landu/contracts';
import { WorkflowsService } from './workflows.service';

@Controller('workflows')
export class WorkflowsController {
  constructor(@Inject(WorkflowsService) private readonly workflowsService: WorkflowsService) {}

  @Post('silent-approval/:milestoneId/schedule')
  scheduleSilentApproval(
    @Param('milestoneId') milestoneId: string,
    @Body() body?: { deliveredAt?: string },
  ) {
    return this.workflowsService.scheduleSilentPositiveApproval({
      milestoneId,
      deliveredAt: body?.deliveredAt ? new Date(body.deliveredAt) : undefined,
    });
  }

  @Post('silent-approval/:milestoneId/cancel-dispute')
  cancelForDispute(@Param('milestoneId') milestoneId: string) {
    return {
      milestoneId,
      cancelledJobs: this.workflowsService.cancelSilentApprovalForDispute(milestoneId),
    };
  }

  @Post('tick')
  runTick(@Body() body?: { simulatedNowIso?: string }) {
    const now = body?.simulatedNowIso ? new Date(body.simulatedNowIso) : new Date();
    return this.workflowsService.runDueJobs(now);
  }

  @Get('jobs')
  listJobs(@Query('refId') refId?: string) {
    return this.workflowsService.listJobs(refId);
  }

  @Post('ops-hours')
  logOpsHours(@Body() body: unknown) {
    const parsed = LogLanduHoursDtoSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.workflowsService.logOpsHours(parsed.data);
  }
}
