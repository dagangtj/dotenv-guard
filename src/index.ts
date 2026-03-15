export { parseEnvFile, parseEnvFileToMap } from './core/parser.js';
export type { EnvEntry } from './core/parser.js';
import { syncCheck as _syncCheck } from './core/sync.js';
export { _syncCheck as syncCheck };
export type { SyncResult } from './core/sync.js';
export { validate, inferRules } from './core/validator.js';
export type { ValidationRule, ValidationError, EnvType } from './core/validator.js';
export { checkLeaks, installPreCommitHook } from './core/leak.js';
export type { LeakResult, LeakEntry } from './core/leak.js';
export { generateExample, ensureGitignore } from './core/generator.js';

// Convenience: guard fonksiyonu — tek çağrıda her şeyi kontrol et
export function guard(options?: {
  envPath?: string;
  examplePath?: string;
  exitOnError?: boolean;
}): { ok: boolean; errors: string[] } {
  const envPath = options?.envPath ?? '.env';
  const examplePath = options?.examplePath ?? '.env.example';
  const exitOnError = options?.exitOnError ?? true;
  const errors: string[] = [];

  try {
    const sync = _syncCheck(envPath, examplePath);
    if (sync.missing.length > 0) {
      errors.push(`Missing variables: ${sync.missing.join(', ')}`);
    }
  } catch (err: any) {
    if (!err.message.includes('not found')) {
      errors.push(err.message);
    }
  }

  if (errors.length > 0 && exitOnError) {
    console.error('\n  dotenv-guard errors:\n');
    errors.forEach(e => console.error(`    ✖ ${e}`));
    console.error('');
    process.exit(1);
  }

  return { ok: errors.length === 0, errors };
}
