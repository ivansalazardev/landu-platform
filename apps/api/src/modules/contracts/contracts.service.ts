import crypto from 'node:crypto';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { SignSowContractDto } from '@landu/contracts';
import { LedgerService, type StoredMilestone } from '../ledger/ledger.service';

export interface SowContractRecord {
  id: string;
  challengeId: string;
  winningProposalId: string;
  clientOrgId: string;
  providerOrgId: string;
  totalPriceCents: number;
  targetWeeks: number;
  eidasEnvelopeId: string;
  pdfStorageKey: string;
  pdfSha256: string;
  pdfBytesBase64: string;
  clientSignedAt: string | null;
  providerSignedAt: string | null;
  status: 'pending_signatures' | 'partially_signed' | 'executed';
  activatedMilestones: StoredMilestone[];
  createdAt: string;
}

export interface VerifactuInvoiceRecord {
  id: string;
  invoiceNumber: string;
  milestoneId: string;
  providerOrgId: string;
  commissionNetCents: number;
  vatRateBps: number;
  vatCents: number;
  totalCents: number;
  previousChainHash: string;
  verifactuChainHash: string;
  issuedAt: string;
}

/**
 * Generates a valid, deterministic single-page PDF-1.4 document containing
 * the bilateral MSA/SOW clauses and 20/40/30/10 Escrow schedule.
 */
export function renderBilateralSowPdf(params: {
  challengeId: string;
  winningProposalId: string;
  totalPriceEur: number;
  targetWeeks: number;
}): Buffer {
  const safeText = `LANDU MSA+SOW | Challenge ${params.challengeId.slice(0, 8)} | Proposal ${params.winningProposalId.slice(0, 8)} | Price EUR ${params.totalPriceEur} | ${params.targetWeeks}w | Escrow 20/40/30/10 | Silent Approval 5bd | Mediation 72h`;
  const stream = `BT /F1 11 Tf 42 740 Td (${safeText}) Tj ET`;
  const pdf = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(stream, 'utf8')} >> stream\n${stream}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    'trailer << /Root 1 0 R >>',
    '%%EOF',
  ].join('\n');
  return Buffer.from(pdf, 'utf8');
}

@Injectable()
export class ContractsService {
  private readonly contracts = new Map<string, SowContractRecord>();
  private readonly contractsByEnvelope = new Map<string, SowContractRecord>();
  private readonly invoices: VerifactuInvoiceRecord[] = [];
  private invoiceSeq = 1;

  constructor(@Inject(LedgerService) private readonly ledgerService: LedgerService) {}

  createSowEnvelope(params: {
    challengeId: string;
    winningProposalId: string;
    clientOrgId: string;
    providerOrgId: string;
    totalPriceCents: number;
    targetWeeks: number;
  }): SowContractRecord {
    const id = crypto.randomUUID();
    const pdfBuf = renderBilateralSowPdf({
      challengeId: params.challengeId,
      winningProposalId: params.winningProposalId,
      totalPriceEur: Math.round(params.totalPriceCents / 100),
      targetWeeks: params.targetWeeks,
    });
    const pdfSha256 = crypto.createHash('sha256').update(pdfBuf).digest('hex');
    const eidasEnvelopeId = `eidas_env_${crypto.randomBytes(6).toString('hex')}`;

    const record: SowContractRecord = {
      id,
      challengeId: params.challengeId,
      winningProposalId: params.winningProposalId,
      clientOrgId: params.clientOrgId,
      providerOrgId: params.providerOrgId,
      totalPriceCents: params.totalPriceCents,
      targetWeeks: params.targetWeeks,
      eidasEnvelopeId,
      pdfStorageKey: `s3://landu-eu-frankfurt/sows/${params.challengeId}/${id}.pdf`,
      pdfSha256,
      pdfBytesBase64: pdfBuf.toString('base64'),
      clientSignedAt: null,
      providerSignedAt: null,
      status: 'pending_signatures',
      activatedMilestones: [],
      createdAt: new Date().toISOString(),
    };

    this.contracts.set(id, record);
    this.contractsByEnvelope.set(eidasEnvelopeId, record);
    return record;
  }

  async signContract(dto: SignSowContractDto): Promise<{
    contract: SowContractRecord;
    sepaVirtualIban?: string;
  }> {
    let contract = Array.from(this.contracts.values()).find(
      (c) => c.challengeId === dto.challengeId && c.winningProposalId === dto.winningProposalId,
    );
    if (!contract) {
      contract = this.createSowEnvelope({
        challengeId: dto.challengeId,
        winningProposalId: dto.winningProposalId,
        clientOrgId: '00000000-0000-4000-8000-000000000001',
        providerOrgId: '10000000-0000-4000-8000-000000000001',
        totalPriceCents: 2_600_000,
        targetWeeks: 8,
      });
    }

    const now = new Date().toISOString();
    if (dto.signerRole === 'client') contract.clientSignedAt = now;
    if (dto.signerRole === 'provider') contract.providerSignedAt = now;

    return this.finalizeIfBothSigned(contract);
  }

  async handleEidasCompletedWebhook(envelopeId: string): Promise<{
    contract: SowContractRecord;
    sepaVirtualIban: string;
  }> {
    const contract = this.contractsByEnvelope.get(envelopeId);
    if (!contract) {
      throw new NotFoundException(`eIDAS envelope ${envelopeId} not found`);
    }
    const now = new Date().toISOString();
    contract.clientSignedAt = contract.clientSignedAt ?? now;
    contract.providerSignedAt = contract.providerSignedAt ?? now;
    const finalized = await this.finalizeIfBothSigned(contract);
    return {
      contract: finalized.contract,
      sepaVirtualIban: finalized.sepaVirtualIban ?? '',
    };
  }

  private async finalizeIfBothSigned(contract: SowContractRecord): Promise<{
    contract: SowContractRecord;
    sepaVirtualIban?: string;
  }> {
    if (contract.clientSignedAt && contract.providerSignedAt) {
      contract.status = 'executed';
      if (contract.activatedMilestones.length === 0) {
        contract.activatedMilestones = await this.ledgerService.initializeProjectMilestones({
          challengeId: contract.challengeId,
          proposalId: contract.winningProposalId,
          clientOrgId: contract.clientOrgId,
          providerOrgId: contract.providerOrgId,
          totalPriceCents: contract.totalPriceCents,
          targetWeeks: contract.targetWeeks,
        });
      }
      return {
        contract,
        sepaVirtualIban: contract.activatedMilestones[0]?.escrowViban ?? undefined,
      };
    }

    contract.status = 'partially_signed';
    return { contract };
  }

  issueVerifactuCommissionInvoice(params: {
    milestoneId: string;
    providerOrgId: string;
    milestoneAmountCents: number;
    takeRateBps?: number;
    vatRateBps?: number;
  }): VerifactuInvoiceRecord {
    const takeRateBps = params.takeRateBps ?? 1000; // 10%
    const vatRateBps = params.vatRateBps ?? 2100; // 21% IVA ES
    const commissionNetCents = Math.round((params.milestoneAmountCents * takeRateBps) / 10_000);
    const vatCents = Math.round((commissionNetCents * vatRateBps) / 10_000);
    const totalCents = commissionNetCents + vatCents;

    const invoiceNumber = `LND-2026-${String(this.invoiceSeq++).padStart(5, '0')}`;
    const previousChainHash =
      this.invoices[this.invoices.length - 1]?.verifactuChainHash ?? 'GENESIS_LANDU_VERIFACTU_2026';
    const issuedAt = new Date().toISOString();

    const verifactuChainHash = crypto
      .createHash('sha256')
      .update(
        `${previousChainHash}|${invoiceNumber}|${params.milestoneId}|${commissionNetCents}|${vatCents}|${totalCents}|${issuedAt}`,
      )
      .digest('hex');

    const record: VerifactuInvoiceRecord = {
      id: crypto.randomUUID(),
      invoiceNumber,
      milestoneId: params.milestoneId,
      providerOrgId: params.providerOrgId,
      commissionNetCents,
      vatRateBps,
      vatCents,
      totalCents,
      previousChainHash,
      verifactuChainHash,
      issuedAt,
    };

    this.invoices.push(record);
    return record;
  }

  listInvoices(): VerifactuInvoiceRecord[] {
    return [...this.invoices];
  }
}
