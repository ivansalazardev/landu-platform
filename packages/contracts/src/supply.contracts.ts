import { z } from 'zod';

export const ProviderReferenceSchema = z.object({
  clientCompanySector: z.string().min(3).max(160),
  contactName: z.string().min(2).max(120),
  contactPhone: z.string().min(6).max(30),
  projectSummary: z.string().min(10).max(500),
  verified: z.boolean().default(false),
});

export const ProviderOnboardingDtoSchema = z.object({
  legalName: z.string().min(2).max(160),
  taxId: z.string().min(5).max(32),
  city: z.string().min(2).max(80),
  contactEmail: z.string().email(),
  teamSize: z.number().int().min(6).max(30),
  seniorRatio: z.number().min(0.2).max(1),
  declaredBlendedRateEur: z.number().min(40).max(180),
  rcPolicyLimitEur: z.number().int().min(300_000),
  rcInsuranceVerified: z.boolean().default(false),
  verticalIds: z.array(z.string().min(2)).min(1),
  erpConnectors: z.array(z.string().min(2)).min(1),
  quarterlyCapacitySlots: z.number().int().min(0).max(12).default(2),
  capabilitiesSummary: z.string().min(20).max(2000),
  references: z.array(ProviderReferenceSchema).min(2).max(4),
  acceptsNonCircumvention18m: z.boolean().refine((v) => v === true, {
    message: 'Debe aceptar la cláusula de no elusión de 18 meses y paridad tarifaria.',
  }),
  acceptsSuccessFee10Pct: z.boolean().refine((v) => v === true, {
    message: 'Debe aceptar la comisión de éxito del 10% sobre hitos liquidados.',
  }),
});
export type ProviderOnboardingDto = z.infer<typeof ProviderOnboardingDtoSchema>;

export const SupplyMatchRequestDtoSchema = z.object({
  challengeId: z.string().uuid().optional(),
  verticalId: z.string().default('automation-ai-es'),
  erpSystem: z.string().min(2),
  briefSummary: z.string().min(10),
  maxCandidates: z.number().int().min(3).max(8).default(6),
});
export type SupplyMatchRequestDto = z.infer<typeof SupplyMatchRequestDtoSchema>;

export const MatchedProviderSchema = z.object({
  organizationId: z.string().uuid(),
  legalName: z.string(),
  city: z.string(),
  teamSize: z.number().int(),
  seniorRatio: z.number(),
  declaredBlendedRateEur: z.number(),
  quarterlyCapacitySlots: z.number().int(),
  consecutiveLosses: z.number().int(),
  antiBurnoutBoostApplied: z.boolean(),
  similarityScore: z.number().min(0).max(1),
  erpConnectorMatch: z.boolean(),
  combinedMatchScore: z.number().min(0).max(100),
});
export type MatchedProvider = z.infer<typeof MatchedProviderSchema>;
