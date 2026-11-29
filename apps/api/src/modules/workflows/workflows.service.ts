import crypto from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { LogLanduHoursDto } from '@landu/contracts';
import { addBusinessDays } from '@landu/core';
import { LedgerService } from '../ledger/ledger.service';
import { ProposalsService } from '../proposals/proposals.service';

export type WorkflowJobKind =
  | 'PROPOSAL_DAY3_OPS_ALERT'
  | 'PROPOSAL_WINDOW_CLOSE_5D'
  | 'SILENT_APPROVAL_REMINDER_72H'
  | 'SILENT_APPROVAL_AUTO_SETTLE_5D'
  | 'DEPOSIT_300_AUTO_REFUND_24H';

export interface ScheduledWorkflowJob {
  id: string;
  kind: WorkflowJobKind;
  refId: string; // challengeId or milestoneId
  runAt: Date;
  status: 'scheduled' | 'executed' | 'cancelled';
  payload: Record<string, unknown>;
  executedAt?: string;
  outcome?: string;
}

export interface OpsHourEntry {
  id: string;
  challengeId: string;
  phase: LogLanduHoursDto['phase'];
  hoursDelta: number;
  note: string;
  createdAt: string;
}

@Injectable()
export class WorkflowsService {
  private readonly jobs = new Map<string, ScheduledWorkflowJob>();
  private readonly opsHours = new Map<string, OpsHourEntry[]>();
  private readonly notifications: Array<{ type: string; refId: string; message: string; at: string }> = [];

  constructor(
    @Inject(LedgerService) private readonly ledgerService: LedgerService,
    @Inject(ProposalsService) private readonly proposalsService: ProposalsService,
  ) {}

  scheduleProposalWindow(params: {
    challengeId: string;
    clientOrgId: string;
    hasDeposit300: boolean;
    startedAt?: Date;
  }): ScheduledWorkflowJob[] {
    const start = params.startedAt ?? new Date();
    const day3 = addBusinessDays(start, 3);
    const day5 = addBusinessDays(start, 5);

    const alertJob: ScheduledWorkflowJob = {
      id: crypto.randomUUID(),
      kind: 'PROPOSAL_DAY3_OPS_ALERT',
      refId: params.challengeId,
      runAt: day3,
      status: 'scheduled',
      payload: { challengeId: params.challengeId },
    };
    const closeJob: ScheduledWorkflowJob = {
      id: crypto.randomUUID(),
      kind: 'PROPOSAL_WINDOW_CLOSE_5D',
      refId: params.challengeId,
      runAt: day5,
      status: 'scheduled',
      payload: {
        challengeId: params.challengeId,
        clientOrgId: params.clientOrgId,
        hasDeposit300: params.hasDeposit300,
      },
    };

    this.jobs.set(alertJob.id, alertJob);
    this.jobs.set(closeJob.id, closeJob);
    return [alertJob, closeJob];
  }

  /**
   * Critical Legal Workflow: schedules 72h reminder + 5-business-day Silent Positive Acceptance.
   */
  scheduleSilentPositiveApproval(params: {
    milestoneId: string;
    deliveredAt?: Date;
  }): { reminder72hJob: ScheduledWorkflowJob; autoSettle5dJob: ScheduledWorkflowJob } {
    const deliveredAt = params.deliveredAt ?? new Date();
    const reminderAt = new Date(deliveredAt.getTime() + 72 * 60 * 60 * 1000);
    const autoSettleAt = addBusinessDays(deliveredAt, 5);

    const reminder72hJob: ScheduledWorkflowJob = {
      id: crypto.randomUUID(),
      kind: 'SILENT_APPROVAL_REMINDER_72H',
      refId: params.milestoneId,
      runAt: reminderAt,
      status: 'scheduled',
      payload: { milestoneId: params.milestoneId },
    };
    const autoSettle5dJob: ScheduledWorkflowJob = {
      id: crypto.randomUUID(),
      kind: 'SILENT_APPROVAL_AUTO_SETTLE_5D',
      refId: params.milestoneId,
      runAt: autoSettleAt,
      status: 'scheduled',
      payload: { milestoneId: params.milestoneId },
    };

    this.jobs.set(reminder72hJob.id, reminder72hJob);
    this.jobs.set(autoSettle5dJob.id, autoSettle5dJob);
    return { reminder72hJob, autoSettle5dJob };
  }

  cancelSilentApprovalForDispute(milestoneId: string): number {
    let cancelled = 0;
    for (const job of this.jobs.values()) {
      if (
        job.refId === milestoneId &&
        job.status === 'scheduled' &&
        (job.kind === 'SILENT_APPROVAL_REMINDER_72H' ||
          job.kind === 'SILENT_APPROVAL_AUTO_SETTLE_5D')
      ) {
        job.status = 'cancelled';
        job.outcome = 'Cancelled immediately due to DISPUTE_72H opened by client';
        cancelled += 1;
      }
    }
    return cancelled;
  }

  /**
   * Deterministic durable-workflow tick processor supporting simulated clocks in tests
   * and Trigger.dev / BullMQ workers in production.
   */
  async runDueJobs(currentTime: Date = new Date()): Promise<ScheduledWorkflowJob[]> {
    const due = Array.from(this.jobs.values())
      .filter((j) => j.status === 'scheduled' && j.runAt.getTime() <= currentTime.getTime())
      .sort((a, b) => a.runAt.getTime() - b.runAt.getTime());

    const executed: ScheduledWorkflowJob[] = [];

    for (const job of due) {
      if (job.status !== 'scheduled') continue;

      if (job.kind === 'PROPOSAL_DAY3_OPS_ALERT') {
        const count = this.proposalsService.listProposalsForChallenge(job.refId).length;
        if (count < 4) {
          this.notifications.push({
            type: 'OPS_LOW_LIQUIDITY_ALERT',
            refId: job.refId,
            message: `Alerta Día 3: solo ${count} propuestas recibidas (< 4). Activar refuerzo de oferta.`,
            at: currentTime.toISOString(),
          });
          job.outcome = `ops_alert_sent (count=${count})`;
        } else {
          job.outcome = `liquidity_healthy (count=${count})`;
        }
      } else if (job.kind === 'PROPOSAL_WINDOW_CLOSE_5D') {
        const count = this.proposalsService.listProposalsForChallenge(job.refId).length;
        if (count < 3 && Boolean(job.payload.hasDeposit300)) {
          const refundJob: ScheduledWorkflowJob = {
            id: crypto.randomUUID(),
            kind: 'DEPOSIT_300_AUTO_REFUND_24H',
            refId: job.refId,
            runAt: new Date(currentTime.getTime() + 24 * 60 * 60 * 1000),
            status: 'scheduled',
            payload: {
              challengeId: job.refId,
              clientOrgId: job.payload.clientOrgId,
            },
          };
          this.jobs.set(refundJob.id, refundJob);
          job.outcome = `window_closed_underfilled (${count} < 3) -> scheduled 24h deposit refund`;
        } else {
          job.outcome = `window_closed_ready_for_top3 (proposals=${count})`;
        }
      } else if (job.kind === 'DEPOSIT_300_AUTO_REFUND_24H') {
        const clientOrgId = String(job.payload.clientOrgId);
        const posted = this.ledgerService.refundDeposit300(job.refId, clientOrgId);
        job.outcome = `deposit_300_refunded (tx=${posted.transaction.id})`;
      } else if (job.kind === 'SILENT_APPROVAL_REMINDER_72H') {
        const ms = this.ledgerService.getMilestone(job.refId);
        if (ms.state === 'DELIVERED_REVIEW') {
          this.notifications.push({
            type: 'CLIENT_72H_SILENT_APPROVAL_REMINDER',
            refId: job.refId,
            message: `Recordatorio 72h: el Hito ${ms.milestoneNumber} se aprobará automáticamente al 5.º día hábil salvo incidencia objetiva.`,
            at: currentTime.toISOString(),
          });
          job.outcome = 'reminder_72h_sent';
        } else {
          job.status = 'cancelled';
          job.outcome = `skipped_state_${ms.state}`;
          continue;
        }
      } else if (job.kind === 'SILENT_APPROVAL_AUTO_SETTLE_5D') {
        const ms = this.ledgerService.getMilestone(job.refId);
        if (ms.state === 'DELIVERED_REVIEW') {
          const settled = await this.ledgerService.autoApproveAndSettleSilent5D(
            job.refId,
            currentTime,
          );
          job.outcome = `auto_settled_90_10 (tx=${settled.settlementTx.id})`;
        } else {
          job.status = 'cancelled';
          job.outcome = `aborted_state_${ms.state}`;
          continue;
        }
      }

      job.status = 'executed';
      job.executedAt = currentTime.toISOString();
      executed.push(job);
    }

    return executed;
  }

  listJobs(refId?: string): ScheduledWorkflowJob[] {
    const all = Array.from(this.jobs.values());
    return refId ? all.filter((j) => j.refId === refId) : all;
  }

  getNotifications() {
    return [...this.notifications];
  }

  logOpsHours(dto: LogLanduHoursDto): {
    challengeId: string;
    totalHoursSpent: number;
    withinTarget75h: boolean;
    entries: OpsHourEntry[];
  } {
    const list = this.opsHours.get(dto.challengeId) ?? [];
    list.push({
      id: crypto.randomUUID(),
      challengeId: dto.challengeId,
      phase: dto.phase,
      hoursDelta: dto.hoursDelta,
      note: dto.note,
      createdAt: new Date().toISOString(),
    });
    this.opsHours.set(dto.challengeId, list);
    const totalHoursSpent = Number(list.reduce((s, e) => s + e.hoursDelta, 0).toFixed(2));
    return {
      challengeId: dto.challengeId,
      totalHoursSpent,
      withinTarget75h: totalHoursSpent <= 7.5,
      entries: list,
    };
  }
}
