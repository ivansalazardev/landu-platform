import crypto from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { sanitizeForBlindScoring } from '@landu/core';

export const LLM_PROVIDER_TRANSPORT = Symbol('LLM_PROVIDER_TRANSPORT');

export interface LlmZdrCompletionRequest {
  purpose: 'brief_generation' | 'blind_top3_scoring';
  region: 'eu-central-1';
  zeroDataRetention: true;
  systemPrompt: string;
  userPromptSanitized: string;
}

export interface LlmZdrCompletionResponse {
  provider: string;
  model: string;
  region: 'eu-central-1';
  zeroDataRetention: true;
  traceId: string;
  content: string;
}

export interface LlmProviderTransport {
  completeZdr(request: LlmZdrCompletionRequest): Promise<LlmZdrCompletionResponse>;
}

export interface PiiRedactionContext {
  companyRealName?: string;
  contactEmail?: string;
  contactPhone?: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sanitizePromptStrict(rawText: string, pii?: PiiRedactionContext): string {
  let clean = sanitizeForBlindScoring(rawText);
  if (pii?.companyRealName && pii.companyRealName.trim().length >= 2) {
    clean = clean.replace(
      new RegExp(escapeRegex(pii.companyRealName.trim()), 'gi'),
      '[COMPANY_REDACTED]',
    );
  }
  if (pii?.contactEmail && pii.contactEmail.trim().length >= 3) {
    clean = clean.replace(
      new RegExp(escapeRegex(pii.contactEmail.trim()), 'gi'),
      '[EMAIL_REDACTED]',
    );
  }
  if (pii?.contactPhone && pii.contactPhone.trim().length >= 6) {
    clean = clean.replace(
      new RegExp(escapeRegex(pii.contactPhone.trim()), 'gi'),
      '[PHONE_REDACTED]',
    );
  }
  return clean;
}

class DefaultEuZdrTransport implements LlmProviderTransport {
  async completeZdr(request: LlmZdrCompletionRequest): Promise<LlmZdrCompletionResponse> {
    return {
      provider: 'eu-zdr-deterministic-gateway',
      model: 'landu-zdr-eu-v1',
      region: 'eu-central-1',
      zeroDataRetention: true,
      traceId: `lf_trace_${crypto.randomBytes(8).toString('hex')}`,
      content: JSON.stringify({
        status: 'ok',
        purpose: request.purpose,
        promptLength: request.userPromptSanitized.length,
      }),
    };
  }
}

@Injectable()
export class LlmGatewayService {
  private readonly transport: LlmProviderTransport;
  private readonly capturedSanitizedPrompts: LlmZdrCompletionRequest[] = [];

  constructor(
    @Optional()
    @Inject(LLM_PROVIDER_TRANSPORT)
    transport?: LlmProviderTransport,
  ) {
    this.transport = transport ?? new DefaultEuZdrTransport();
  }

  getLastDispatchedRequest(): LlmZdrCompletionRequest | undefined {
    return this.capturedSanitizedPrompts[this.capturedSanitizedPrompts.length - 1];
  }

  async completeSanitized(params: {
    purpose: 'brief_generation' | 'blind_top3_scoring';
    systemPrompt: string;
    rawUserPrompt: string;
    pii?: PiiRedactionContext;
  }): Promise<LlmZdrCompletionResponse> {
    const userPromptSanitized = sanitizePromptStrict(params.rawUserPrompt, params.pii);
    const request: LlmZdrCompletionRequest = {
      purpose: params.purpose,
      region: 'eu-central-1',
      zeroDataRetention: true,
      systemPrompt: params.systemPrompt,
      userPromptSanitized,
    };

    this.capturedSanitizedPrompts.push(request);
    return this.transport.completeZdr(request);
  }
}
