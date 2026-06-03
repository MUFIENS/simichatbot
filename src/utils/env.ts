import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['silent', 'fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  SESSION_DIR: z.string().default('auth'),
  PORT: z.string().default('3000'),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  AI_COOLDOWN_MS: z.coerce.number().default(2000),
});

type EnvConfig = z.infer<typeof envSchema>;

export let env: EnvConfig;

export function validateEnv(): EnvConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.format());
    throw new Error('Invalid environment variables');
  }
  env = parsed.data;
  return env;
}

// Ensure env is populated if this module is imported (except in tests where we call validateEnv manually)
if (process.env.NODE_ENV !== 'test') {
  validateEnv();
}
