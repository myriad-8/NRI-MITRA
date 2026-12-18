export const TRACKED_ENV_KEYS = [
  'RESEND_API_KEY',
  'RESEND_FROM',
  'NOTIFY_EMAIL',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'ADMIN_PASSWORD',
  'ADMIN_JWT_SECRET',
] as const;

export type TrackedEnvKey = (typeof TRACKED_ENV_KEYS)[number];
export type EnvPresenceMap = Record<TrackedEnvKey, boolean>;

/**
 * Normalizes an environment variable value by trimming whitespace and
 * stripping surrounding single or double quotes. Returns undefined if empty.
 */
export function normalizeEnvValue(raw: string | undefined): string | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  let value = raw.trim();
  while (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value.length > 0 ? value : undefined;
}

export function getEnvValue(key: string): string | undefined {
  return normalizeEnvValue(process.env[key]);
}

export function getEnvPresence(): EnvPresenceMap {
  return {
    RESEND_API_KEY: Boolean(getEnvValue('RESEND_API_KEY')),
    RESEND_FROM: Boolean(getEnvValue('RESEND_FROM')),
    NOTIFY_EMAIL: Boolean(getEnvValue('NOTIFY_EMAIL')),
    SUPABASE_URL: Boolean(getEnvValue('SUPABASE_URL')),
    SUPABASE_SERVICE_KEY: Boolean(getEnvValue('SUPABASE_SERVICE_KEY')),
    ADMIN_PASSWORD: Boolean(getEnvValue('ADMIN_PASSWORD')),
    ADMIN_JWT_SECRET: Boolean(getEnvValue('ADMIN_JWT_SECRET')),
  };
}
