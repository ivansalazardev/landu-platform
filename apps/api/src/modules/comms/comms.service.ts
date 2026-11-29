import crypto from 'node:crypto';
import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthSessionUser, QaAnswerDto, QaQuestionDto } from '@landu/contracts';
import { sanitizeForBlindScoring } from '@landu/core';
import { ProposalsService } from '../proposals/proposals.service';

export interface QaThreadRecord {
  id: string;
  challengeId: string;
  askedByAnonymousLabel: string;
  questionSanitized: string;
  questionDlpFlagged: boolean;
  answerSanitized: string | null;
  answerDlpFlagged: boolean;
  broadcastToAllInvited: boolean;
  createdAt: string;
  answeredAt: string | null;
}

export function applyAntiLeakageDlp(rawText: string): {
  sanitized: string;
  dlpFlagged: boolean;
} {
  const sanitized = sanitizeForBlindScoring(rawText).replace(
    /\b(?:www\.[a-z0-9.-]+\.[a-z]{2,})\b/gi,
    '[URL_REDACTED]',
  );
  return {
    sanitized,
    dlpFlagged: sanitized !== rawText,
  };
}

@Injectable()
export class CommsService {
  private readonly threads = new Map<string, QaThreadRecord[]>();

  constructor(@Inject(ProposalsService) private readonly proposalsService: ProposalsService) {}

  askQuestion(actor: AuthSessionUser, dto: QaQuestionDto): QaThreadRecord {
    const isProvider = actor.role === 'provider_owner' || actor.role === 'provider_tech';
    if (isProvider && !this.proposalsService.isProviderInvited(dto.challengeId, actor.organizationId)) {
      throw new ForbiddenException('Uninvited provider cannot post questions to this Q&A board');
    }

    const dlp = applyAntiLeakageDlp(dto.questionText);
    const list = this.threads.get(dto.challengeId) ?? [];
    const thread: QaThreadRecord = {
      id: crypto.randomUUID(),
      challengeId: dto.challengeId,
      askedByAnonymousLabel: `Boutique Invitada #${list.length + 1}`,
      questionSanitized: dlp.sanitized,
      questionDlpFlagged: dlp.dlpFlagged,
      answerSanitized: null,
      answerDlpFlagged: false,
      broadcastToAllInvited: true,
      createdAt: new Date().toISOString(),
      answeredAt: null,
    };

    list.push(thread);
    this.threads.set(dto.challengeId, list);
    return thread;
  }

  answerQuestion(threadId: string, dto: QaAnswerDto): QaThreadRecord {
    const dlp = applyAntiLeakageDlp(dto.answerText);
    for (const list of this.threads.values()) {
      const found = list.find((t) => t.id === threadId);
      if (found) {
        found.answerSanitized = dlp.sanitized;
        found.answerDlpFlagged = dlp.dlpFlagged;
        found.broadcastToAllInvited = true;
        found.answeredAt = new Date().toISOString();
        return found;
      }
    }
    throw new NotFoundException(`Q&A thread ${threadId} not found`);
  }

  listThreadsForChallenge(actor: AuthSessionUser, challengeId: string): QaThreadRecord[] {
    const isProvider = actor.role === 'provider_owner' || actor.role === 'provider_tech';
    if (isProvider && !this.proposalsService.isProviderInvited(challengeId, actor.organizationId)) {
      throw new ForbiddenException('Uninvited provider cannot view this Q&A board');
    }
    return this.threads.get(challengeId) ?? [];
  }
}
