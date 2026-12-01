import { describe, expect, it } from 'vitest';
import { loadConfig } from '../config.js';

const VALID_PROD_SECRETS = {
  ACCESS_TOKEN_SECRET: 'a'.repeat(32),
  REFRESH_TOKEN_SECRET: 'b'.repeat(32),
  COOKIE_SECRET: 'c'.repeat(32),
};

describe('config', () => {
  it('applies documented defaults', () => {
    const config = loadConfig({});

    expect(config.NODE_ENV).toBe('development');
    expect(config.PORT).toBe(4000);
    expect(config.MONGODB_URI).toBe('mongodb://127.0.0.1:27017/to_gather?replicaSet=rs0');
    expect(config.corsOrigins).toEqual(['http://localhost:5173']);
    expect(config.LOG_LEVEL).toBe('info');
    expect(config.ACCESS_TOKEN_TTL).toBe('15m');
    expect(config.REFRESH_TOKEN_TTL).toBe('7d');
    expect(config.IDEMPOTENCY_TTL_HOURS).toBe(24);
    expect(config.idempotencyTtlSeconds).toBe(86_400);
    expect(config.trustProxy).toBe(false);
  });

  it('parses comma-separated CORS origins and trust proxy forms', () => {
    const config = loadConfig({
      CORS_ORIGINS: 'http://localhost:5173, https://app.example.com',
      TRUST_PROXY: '2',
    });

    expect(config.corsOrigins).toEqual(['http://localhost:5173', 'https://app.example.com']);
    expect(config.trustProxy).toBe(2);
    expect(loadConfig({ TRUST_PROXY: 'true' }).trustProxy).toBe(true);
    expect(loadConfig({ TRUST_PROXY: 'loopback' }).trustProxy).toBe('loopback');
    expect(loadConfig({ TRUST_PROXY: 'false' }).trustProxy).toBe(false);
  });

  it('requires explicit >=32 char secrets in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/ACCESS_TOKEN_SECRET/);
    expect(() =>
      loadConfig({ NODE_ENV: 'production', ...VALID_PROD_SECRETS, COOKIE_SECRET: 'short' }),
    ).toThrow(/COOKIE_SECRET/);
  });

  it('accepts production when all secrets are explicit and long enough', () => {
    const config = loadConfig({ NODE_ENV: 'production', ...VALID_PROD_SECRETS });
    expect(config.isProduction).toBe(true);
    expect(config.ACCESS_TOKEN_SECRET).toHaveLength(32);
  });

  it('rejects invalid ports and token TTLs', () => {
    expect(() => loadConfig({ PORT: 'not-a-number' })).toThrow(/PORT/);
    expect(() => loadConfig({ ACCESS_TOKEN_TTL: '15 minutes' })).toThrow(/ACCESS_TOKEN_TTL/);
    expect(() => loadConfig({ LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
  });
});
