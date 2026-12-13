export interface DatabaseConnectionConfig {
  runtimeUrl: string | null;
  migrationUrl: string | null;
  mode: 'neon' | 'local_preview_fallback';
}

export function loadAppEnv(cwd = process.cwd()): void {
  const fs = (globalThis as { process?: { getBuiltinModule?: (name: string) => { existsSync: (path: string) => boolean; readFileSync: (path: string, encoding: string) => string } } }).process?.getBuiltinModule?.('node:fs');
  const path = (globalThis as { process?: { getBuiltinModule?: (name: string) => { resolve: (...parts: string[]) => string } } }).process?.getBuiltinModule?.('node:path');
  if (!fs || !path) return;
  const apply = (filePath: string) => {
    if (!fs.existsSync(filePath)) return;
    for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (process.env[key] === undefined) process.env[key] = value;
    }
  };
  apply(path.resolve(cwd, '.env.local'));
  apply(path.resolve(cwd, '.env'));
}

export function resolveDatabaseConnectionConfig(env: NodeJS.ProcessEnv = process.env): DatabaseConnectionConfig {
  const pooled = env.DATABASE_URL?.trim() || null;
  const unpooled = env.DATABASE_URL_UNPOOLED?.trim() || null;
  const runtimeUrl = pooled || unpooled;
  const migrationUrl = unpooled || pooled;
  return {
    runtimeUrl,
    migrationUrl,
    mode: runtimeUrl ? 'neon' : 'local_preview_fallback',
  };
}

export function summarizeEnvReadiness(env: NodeJS.ProcessEnv = process.env) {
  return {
    databaseConfigured: Boolean(env.DATABASE_URL?.trim() || env.DATABASE_URL_UNPOOLED?.trim()),
    unpooledMigrationConfigured: Boolean(env.DATABASE_URL_UNPOOLED?.trim()),
    resendConfigured: Boolean(env.RESEND_API_KEY?.trim() && (env.RESEND_FROM_EMAIL?.trim() || env.EMAIL_FROM?.trim())),
    ga4MeasurementConfigured: Boolean(env.VITE_GA4_MEASUREMENT_ID?.trim()),
    ga4DataApiConfigured: Boolean(env.GA4_PROPERTY_ID?.trim() && env.GA4_SERVICE_ACCOUNT_JSON?.trim()),
  };
}
