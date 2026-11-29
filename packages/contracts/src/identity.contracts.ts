import { z } from 'zod';

export const OrgTypeSchema = z.enum(['client', 'provider', 'landu_internal']);
export type OrgType = z.infer<typeof OrgTypeSchema>;

export const MemberRoleSchema = z.enum([
  'buyer_admin',
  'buyer_approver',
  'finance_viewer',
  'provider_owner',
  'provider_tech',
  'landu_mediator',
  'landu_admin',
]);
export type MemberRole = z.infer<typeof MemberRoleSchema>;

export const KybStatusSchema = z.enum(['pending', 'verified', 'rejected']);
export type KybStatus = z.infer<typeof KybStatusSchema>;

export const RegisterOrganizationDtoSchema = z.object({
  type: OrgTypeSchema,
  legalName: z.string().min(2).max(160),
  taxId: z.string().min(5).max(32),
  countryCode: z.string().length(2).default('ES'),
  employeeBand: z.string().min(2).max(40).optional(),
  ownerRole: MemberRoleSchema.optional(),
});
export type RegisterOrganizationDto = z.infer<typeof RegisterOrganizationDtoSchema>;

export const UpdateKybStatusDtoSchema = z.object({
  kybStatus: KybStatusSchema,
  externalPspAccountId: z.string().min(3).max(128).optional(),
  rcInsuranceVerified: z.boolean().optional(),
  rcPolicyLimitEur: z.number().int().min(300_000).optional(),
});
export type UpdateKybStatusDto = z.infer<typeof UpdateKybStatusDtoSchema>;

export const AuthSessionUserSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  organizationId: z.string().uuid(),
  orgType: OrgTypeSchema,
  role: MemberRoleSchema,
});
export type AuthSessionUser = z.infer<typeof AuthSessionUserSchema>;
