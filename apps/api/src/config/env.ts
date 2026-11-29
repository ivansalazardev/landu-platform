import { z } from 'zod';

export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  HOST: z.string().min(1).default('0.0.0.0'),
  DATA_RESIDENCY_REGION: z.string().min(2).default('eu-central-1'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16).default('landu-dev-jwt-secret-change-in-prod'),
  ESCROW_PROVIDER: z.enum(['stripe_connect', 'mangopay']).default('stripe_connect'),
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  if (raw === process.env && cachedEnv) {
    return cachedEnv;
  }
  const parsed = EnvSchema.parse(raw);
  if (raw === process.env) {
    cachedEnv = parsed;
  }
  return parsed;
}
