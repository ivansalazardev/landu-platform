import type {
  BenchmarkQueryDto,
  BriefInterviewInput,
  GenerateBriefResponse,
  LogLanduHoursDto,
  MilestoneActionDto,
  ProviderOnboardingDto,
  QaQuestionDto,
  ScoringOverrideDto,
  SignSowContractDto,
  SubmitProposalDto,
  Top3ComparisonResponse,
} from '@landu/contracts';

const DEFAULT_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface RequestOptions {
  token?: string;
  organizationId?: string;
  userId?: string;
  role?: string;
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  auth?: RequestOptions,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth?.token) headers.set('Authorization', `Bearer ${auth.token}`);
  if (auth?.organizationId) headers.set('x-landu-org-id', auth.organizationId);
  if (auth?.userId) headers.set('x-landu-user-id', auth.userId);
  if (auth?.role) headers.set('x-landu-role', auth.role);

  const response = await fetch(`${DEFAULT_API_BASE}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = await response.text();
    }
    const msg =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? String((payload as { message: unknown }).message)
        : `API error ${response.status}`;
    throw new ApiClientError(response.status, msg, payload);
  }

  return (await response.json()) as T;
}

export const landuApi = {
  getHealth: () =>
    apiFetch<{ status: 'ok'; service: string; region: string; timestamp: string }>('/health'),

  applyFoundingPartner: (payload: ProviderOnboardingDto, auth?: RequestOptions) =>
    apiFetch<{ organizationId: string; status: string; kybStatus: string }>(
      '/supply/founding-partners',
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  generateBrief: (challengeId: string, payload: BriefInterviewInput, auth?: RequestOptions) =>
    apiFetch<GenerateBriefResponse>(
      `/briefs/${encodeURIComponent(challengeId)}/generate`,
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  getVerticalPack: (verticalId = 'automation-ai-es') =>
    apiFetch<Record<string, unknown>>(`/briefs/vertical-packs/${encodeURIComponent(verticalId)}`),

  submitProposal: (payload: SubmitProposalDto, auth?: RequestOptions) =>
    apiFetch<{ proposalId: string; parityWarning: string | null }>(
      '/proposals',
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  postQaQuestion: (payload: QaQuestionDto, auth?: RequestOptions) =>
    apiFetch<{ id: string; bodySanitized: string; dlpFlagged: boolean }>(
      '/comms/qa',
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  getTop3Comparison: (challengeId: string, auth?: RequestOptions) =>
    apiFetch<Top3ComparisonResponse>(
      `/scoring/${encodeURIComponent(challengeId)}/top3`,
      { method: 'GET' },
      auth,
    ),

  overrideScoringHitl: (challengeId: string, payload: ScoringOverrideDto, auth?: RequestOptions) =>
    apiFetch<Top3ComparisonResponse>(
      `/scoring/${encodeURIComponent(challengeId)}/override`,
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  signSowContract: (payload: SignSowContractDto, auth?: RequestOptions) =>
    apiFetch<{ contractId: string; status: string; sepaVirtualIban?: string }>(
      '/contracts/sow/sign',
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  executeMilestoneAction: (payload: MilestoneActionDto, auth?: RequestOptions) =>
    apiFetch<{ milestoneId: string; state: string; silentApprovalDeadlineAt?: string }>(
      `/ledger/milestones/${encodeURIComponent(payload.milestoneId)}/transition`,
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  logLanduOpsHours: (payload: LogLanduHoursDto, auth?: RequestOptions) =>
    apiFetch<{ challengeId: string; totalHoursSpent: number }>(
      '/workflows/ops-hours',
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),

  getBenchmarkEstimate: (query: BenchmarkQueryDto) => {
    const params = new URLSearchParams({
      erpSystem: query.erpSystem,
      processType: query.processType,
      apiConfirmed: String(query.apiConfirmed),
      targetWeeks: String(query.targetWeeks),
    });
    return apiFetch<{
      sampleSize: number;
      kAnonymityMet: boolean;
      estimatedLowEur: number;
      estimatedMidEur: number;
      estimatedHighEur: number;
      avgErsScore: number;
      typicalWeeks: number;
    }>(`/analytics/benchmark?${params.toString()}`);
  },
};
