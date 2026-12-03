import { z } from 'zod';
import dotenv from 'dotenv';

// Tests must never silently pick up a developer's local .env file.
const initialNodeEnv = process.env.NODE_ENV ?? 'development';
if (initialNodeEnv !== 'test') {
  dotenv.config();
}

const DEV_ACCESS_TOKEN_SECRET = 'dev-only-access-token-secret-change-me!';
const DEV_REFRESH_TOKEN_SECRET = 'dev-only-refresh-token-secret-change-me';
const DEV_COOKIE_SECRET = 'dev-only-cookie-secret-change-me-00000000';

const SECRET_KEYS = ['ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET', 'COOKIE_SECRET'];
const DEV_SECRETS = new Set([DEV_ACCESS_TOKEN_SECRET, DEV_REFRESH_TOKEN_SECRET, DEV_COOKIE_SECRET]);

const ttl = (defaultValue) =>
  z
    .string()
    .regex(/^\d+[smhd]$/, 'Must be a duration such as 15m, 7d or 3600s')
    .default(defaultValue);

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(0).max(65535).default(4000),
    MONGODB_URI: z
      .string()
      .min(1, 'MONGODB_URI is required')
      .default('mongodb://127.0.0.1:27017/to_gather?replicaSet=rs0'),
    CORS_ORIGINS: z.string().default('http://localhost:5173'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    ACCESS_TOKEN_SECRET: z.string().min(1).default(DEV_ACCESS_TOKEN_SECRET),
    REFRESH_TOKEN_SECRET: z.string().min(1).default(DEV_REFRESH_TOKEN_SECRET),
    COOKIE_SECRET: z.string().min(1).default(DEV_COOKIE_SECRET),
    ACCESS_TOKEN_TTL: ttl('15m'),
    REFRESH_TOKEN_TTL: ttl('7d'),
    VERIFICATION_TOKEN_TTL: ttl('24h'),
    PASSWORD_RESET_TOKEN_TTL: ttl('1h'),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
    DEV_MAIL_DIR: z.string().min(1).default('.dev-mail'),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
    IDEMPOTENCY_TTL_HOURS: z.coerce.number().int().positive().default(24),
    TRUST_PROXY: z.string().default('false'),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    for (const key of SECRET_KEYS) {
      const value = env[key];
      if (value.length < 32 || DEV_SECRETS.has(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} must be explicitly supplied in production and be at least 32 characters long`,
        });
      }
    }
  });

/**
 * Express accepts `true`, `false`, a hop count or a trust string such as
 * "loopback" or a CIDR list. Keep the raw value for express and expose a
 * normalized variant.
 */
function normalizeTrustProxy(value) {
  const trimmed = String(value).trim();
  const lowered = trimmed.toLowerCase();
  if (lowered === 'true') return true;
  if (lowered === 'false' || lowered === '') return false;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

function normalize(env) {
  return Object.freeze({
    NODE_ENV: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    isDevelopment: env.NODE_ENV === 'development',
    isTest: env.NODE_ENV === 'test',
    PORT: env.PORT,
    MONGODB_URI: env.MONGODB_URI,
    CORS_ORIGINS: env.CORS_ORIGINS,
    corsOrigins: env.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    LOG_LEVEL: env.LOG_LEVEL,
    ACCESS_TOKEN_SECRET: env.ACCESS_TOKEN_SECRET,
    REFRESH_TOKEN_SECRET: env.REFRESH_TOKEN_SECRET,
    COOKIE_SECRET: env.COOKIE_SECRET,
    ACCESS_TOKEN_TTL: env.ACCESS_TOKEN_TTL,
    REFRESH_TOKEN_TTL: env.REFRESH_TOKEN_TTL,
    VERIFICATION_TOKEN_TTL: env.VERIFICATION_TOKEN_TTL,
    PASSWORD_RESET_TOKEN_TTL: env.PASSWORD_RESET_TOKEN_TTL,
    BCRYPT_ROUNDS: env.BCRYPT_ROUNDS,
    AUTH_RATE_LIMIT_MAX: env.AUTH_RATE_LIMIT_MAX,
    DEV_MAIL_DIR: env.DEV_MAIL_DIR,
    RATE_LIMIT_WINDOW_MS: env.RATE_LIMIT_WINDOW_MS,
    RATE_LIMIT_MAX: env.RATE_LIMIT_MAX,
    IDEMPOTENCY_TTL_HOURS: env.IDEMPOTENCY_TTL_HOURS,
    idempotencyTtlSeconds: env.IDEMPOTENCY_TTL_HOURS * 60 * 60,
    TRUST_PROXY: env.TRUST_PROXY,
    trustProxy: normalizeTrustProxy(env.TRUST_PROXY),
  });
}

/**
 * Parse and validate an environment object. Exposed for tests and for tooling
 * that must validate a candidate environment before use.
 */
export function loadConfig(env = process.env) {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const summary = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '(env)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${summary}`);
  }
  return normalize(parsed.data);
}

export const config = loadConfig();
