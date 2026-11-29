import { BadRequestException, Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { BriefInterviewInputSchema } from '@landu/contracts';
import { BriefingService } from './briefing.service';

@Controller('briefs')
export class BriefingController {
  constructor(@Inject(BriefingService) private readonly briefingService: BriefingService) {}

  @Get('vertical-packs')
  listVerticalPacks() {
    return this.briefingService.listVerticalPacks();
  }

  @Get('vertical-packs/:verticalId')
  getVerticalPack(@Param('verticalId') verticalId: string) {
    return this.briefingService.getVerticalPack(verticalId);
  }

  @Post('drafts')
  saveDraft(@Body() body: { clientOrgId?: string; draft?: Record<string, unknown>; id?: string }) {
    const clientOrgId = body.clientOrgId ?? '00000000-0000-4000-8000-000000000001';
    return this.briefingService.saveDraft(clientOrgId, body.draft ?? {}, body.id);
  }

  @Get()
  listChallenges() {
    return this.briefingService.listChallenges();
  }

  @Get(':id')
  getChallenge(@Param('id') id: string) {
    return this.briefingService.getChallenge(id);
  }

  @Post(':id/generate')
  async generateBrief(@Param('id') id: string, @Body() body: unknown) {
    const parsed = BriefInterviewInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.briefingService.generateBrief(id, parsed.data);
  }
}
