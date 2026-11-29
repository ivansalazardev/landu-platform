import crypto from 'node:crypto';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  BriefInterviewInputSchema,
  GenerateBriefResponseSchema,
  type BriefInterviewInput,
  type GenerateBriefResponse,
} from '@landu/contracts';
import {
  AUTOMATION_AI_ES_PACK,
  StandardizedBriefSchema,
  calculatePainScore,
  type VerticalPack,
} from '@landu/core';
import { LlmGatewayService, sanitizePromptStrict } from '../../infrastructure/llm/llm-gateway.service';

export interface StoredChallengeRecord {
  id: string;
  publicCode: string;
  clientOrgId: string;
  verticalId: string;
  status: GenerateBriefResponse['status'];
  interviewDraft: Partial<BriefInterviewInput>;
  generated?: GenerateBriefResponse;
  llmTraceId?: string;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class BriefingService {
  private readonly verticalPacks = new Map<string, VerticalPack>([
    [AUTOMATION_AI_ES_PACK.id, AUTOMATION_AI_ES_PACK],
  ]);
  private readonly challenges = new Map<string, StoredChallengeRecord>();
  private sequenceCounter = 42;

  constructor(@Inject(LlmGatewayService) private readonly llmGateway: LlmGatewayService) {}

  getVerticalPack(verticalId: string): VerticalPack {
    const pack = this.verticalPacks.get(verticalId);
    if (!pack) {
      throw new NotFoundException(`VerticalPack '${verticalId}' not found`);
    }
    return pack;
  }

  listVerticalPacks(): VerticalPack[] {
    return Array.from(this.verticalPacks.values());
  }

  saveDraft(clientOrgId: string, draft: Partial<BriefInterviewInput>, existingId?: string): StoredChallengeRecord {
    const id = existingId ?? crypto.randomUUID();
    const existing = this.challenges.get(id);
    const now = new Date().toISOString();
    const publicCode = existing?.publicCode ?? `LND-2026-${String(++this.sequenceCounter).padStart(3, '0')}`;

    const record: StoredChallengeRecord = {
      id,
      publicCode,
      clientOrgId: existing?.clientOrgId ?? clientOrgId,
      verticalId: draft.verticalId ?? existing?.verticalId ?? AUTOMATION_AI_ES_PACK.id,
      status: existing?.status ?? 'draft',
      interviewDraft: { ...(existing?.interviewDraft ?? {}), ...draft },
      generated: existing?.generated,
      llmTraceId: existing?.llmTraceId,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    this.challenges.set(id, record);
    return record;
  }

  getChallenge(challengeId: string): StoredChallengeRecord {
    const found = this.challenges.get(challengeId);
    if (!found) {
      throw new NotFoundException(`Challenge '${challengeId}' not found`);
    }
    return found;
  }

  listChallenges(): StoredChallengeRecord[] {
    return Array.from(this.challenges.values());
  }

  async generateBrief(
    challengeId: string,
    rawInput: BriefInterviewInput,
    clientOrgId = '00000000-0000-4000-8000-000000000001',
  ): Promise<GenerateBriefResponse> {
    const input = BriefInterviewInputSchema.parse(rawInput);
    const pack = this.getVerticalPack(input.verticalId);
    const record = this.saveDraft(clientOrgId, input, challengeId);

    const pain = calculatePainScore({
      quantifiedCostText: input.quantifiedCostText,
      successKpiText: input.successKpiText,
      deciderInvolvement: input.deciderInvolvement,
      commitmentMode: input.commitmentMode,
      apiConfirmed: input.apiConfirmed,
      budgetMinEur: input.budgetMinEur,
      budgetMaxEur: input.budgetMaxEur,
      erpSystem: input.erpSystem,
    });

    const pii = {
      companyRealName: input.companyRealName,
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
    };

    const rawPrompt = [
      `Perfil empresa: ${input.companySectorProfile}`,
      input.companyRealName ? `Empresa (confidencial): ${input.companyRealName}` : '',
      input.contactEmail ? `Email contacto: ${input.contactEmail}` : '',
      input.contactPhone ? `Teléfono: ${input.contactPhone}` : '',
      `Proceso manual: ${input.manualProcessPain}`,
      `Coste actual: ${input.quantifiedCostText}`,
      `KPI objetivo: ${input.successKpiText}`,
      `ERP: ${input.erpSystem} (${input.infraMode}, apiConfirmed=${String(input.apiConfirmed)})`,
      `Formatos: ${input.dataFormats}`,
      `Usuarios: ${input.usersSummary}`,
      `Seguridad: ${input.securityRequirements}`,
      `Horquilla EUR: ${input.budgetMinEur}-${input.budgetMaxEur}, Plazo: ${input.targetWeeks} semanas`,
    ]
      .filter(Boolean)
      .join('\n');

    const llmRes = await this.llmGateway.completeSanitized({
      purpose: 'brief_generation',
      systemPrompt:
        'Principal Solutions Architect Landu (ZDR UE). Genera un pliego técnico estandarizado sin ambigüedades ni PII.',
      rawUserPrompt: rawPrompt,
      pii,
    });

    const anonymizedProfile = sanitizePromptStrict(input.companySectorProfile, pii);
    const mustHaveScope = [
      `Automatización end-to-end del proceso: ${sanitizePromptStrict(input.manualProcessPain, pii)}`,
      `Integración validada con ${input.erpSystem} procesando ${sanitizePromptStrict(input.dataFormats, pii)}`,
      `Cumplimiento de KPI binario: ${sanitizePromptStrict(input.successKpiText, pii)}`,
      `Despliegue en infraestructura UE cumpliendo: ${sanitizePromptStrict(input.securityRequirements, pii)}`,
    ];

    if (pain.hito1AssumptionClause) {
      mustHaveScope.push(pain.hito1AssumptionClause);
    }

    const explicitExclusions = [
      'Migración completa de versión o reimplantación del ERP corporativo (fuera de alcance Fase 1).',
      'Desarrollo de aplicaciones móviles nativas o integraciones fuera de los flujos descritos.',
      'Licencias recurrentes de terceros (deben declararse por separado como Run Cost mensual).',
    ];

    const brief = StandardizedBriefSchema.parse({
      publicCode: record.publicCode,
      verticalId: pack.id,
      anonymizedCompanyProfile: anonymizedProfile,
      painScore: pain.painScore,
      budgetMaxEur: input.budgetMaxEur,
      targetWeeks: input.targetWeeks,
      erpSystem: input.erpSystem,
      apiConfirmed: input.apiConfirmed,
      mustHaveScope,
      explicitExclusions,
      commitmentMode: input.commitmentMode,
    });

    const milestonesBlueprint = pack.defaultMilestones.map((m) => ({
      number: m.number,
      weightPct: m.weightPct,
      title: m.title,
      acceptanceCriteria:
        m.number === 1 && pain.hito1AssumptionClause
          ? `${m.acceptanceCriteria} ${pain.hito1AssumptionClause}`
          : m.acceptanceCriteria,
      estimatedEur: Math.round((pain.benchmarkEur.mid * m.weightPct) / 100),
    }));

    const anonymizedMarkdown = [
      `# Pliego Técnico Estandarizado (RFP Ligero) — ${brief.publicCode}`,
      ``,
      `- **Vertical:** ${pack.displayName}`,
      `- **Perfil Cliente (Anonimizado):** ${brief.anonymizedCompanyProfile}`,
      `- **Pain Score Landu:** ${brief.painScore}/20 (${pain.qualified ? 'APTO LICITACIÓN' : 'EN REVISIÓN'})`,
      `- **Horquilla Presupuestaria:** ${input.budgetMinEur.toLocaleString('es-ES')} € – ${input.budgetMaxEur.toLocaleString('es-ES')} € (Benchmark Landu: ${pain.benchmarkEur.low.toLocaleString('es-ES')} € – ${pain.benchmarkEur.high.toLocaleString('es-ES')} €)`,
      `- **Plazo Objetivo:** ${brief.targetWeeks} semanas · **Compromiso:** ${brief.commitmentMode}`,
      ``,
      `## 1. Contexto Operativo y Dolor Cuantificado`,
      `${sanitizePromptStrict(input.manualProcessPain, pii)}`,
      `Impacto actual: ${sanitizePromptStrict(input.quantifiedCostText, pii)}`,
      ``,
      `## 2. Objetivo de Negocio y KPI de Aceptación Final`,
      `${sanitizePromptStrict(input.successKpiText, pii)}`,
      ``,
      `## 3. Mapa de Sistemas y Datos`,
      `- ERP / Sistema nuclear: **${brief.erpSystem}** (${input.infraMode}, API confirmada: ${brief.apiConfirmed ? 'Sí' : 'No'})`,
      `- Formatos de entrada: ${sanitizePromptStrict(input.dataFormats, pii)}`,
      `- Usuarios y sponsor interno: ${sanitizePromptStrict(input.usersSummary, pii)} · ${sanitizePromptStrict(input.internalOwnerCommitment, pii)}`,
      ``,
      `## 4. Alcance Funcional Cerrado (Must-Haves) vs. Exclusiones`,
      ...mustHaveScope.map((item) => `- [MUST] ${item}`),
      ...explicitExclusions.map((item) => `- [OUT] ${item}`),
      ``,
      `## 5. Requisitos No Funcionales (UE & ZDR)`,
      `- ${sanitizePromptStrict(input.securityRequirements, pii)}`,
      `- Inferencia LLM bajo garantía contractual Zero Data Retention (UE · Frankfurt).`,
      ``,
      `## 6. Calendario Escrow SEPA (4 Hitos: 20% / 40% / 30% / 10%)`,
      ...milestonesBlueprint.map(
        (m) =>
          `- **Hito ${m.number} (${m.weightPct}% · ~${m.estimatedEur.toLocaleString('es-ES')} €) — ${m.title}:** ${m.acceptanceCriteria}`,
      ),
    ].join('\n');

    const response = GenerateBriefResponseSchema.parse({
      challengeId: record.id,
      publicCode: brief.publicCode,
      status: pain.qualified ? 'qualified_published' : 'draft',
      painScore: pain.painScore,
      qualified: pain.qualified,
      requiresHito1AssumptionClause: pain.requiresHito1AssumptionClause,
      hito1AssumptionClause: pain.hito1AssumptionClause,
      benchmarkEur: pain.benchmarkEur,
      brief,
      anonymizedMarkdown,
      milestonesBlueprint,
    });

    record.status = response.status;
    record.generated = response;
    record.llmTraceId = llmRes.traceId;
    record.updatedAt = new Date().toISOString();
    this.challenges.set(record.id, record);

    return response;
  }
}
