import { readFileSync, existsSync } from 'fs';
import { parseEnvFile } from './parser.js';

export interface SyncResult {
  missing: string[];      // .env.example'da var ama .env'de yok
  extra: string[];        // .env'de var ama .env.example'da yok
  synced: string[];       // İkisinde de var
  examplePath: string;
  envPath: string;
}

export function syncCheck(
  envPath: string = '.env',
  examplePath: string = '.env.example'
): SyncResult {
  if (!existsSync(examplePath)) {
    throw new Error(`${examplePath} not found. Run "dotenv-guard init" to create one.`);
  }

  const exampleContent = readFileSync(examplePath, 'utf-8');
  const exampleKeys = new Set(parseEnvFile(exampleContent).map(e => e.key));

  let envKeys = new Set<string>();
  if (existsSync(envPath)) {
    const envContent = readFileSync(envPath, 'utf-8');
    envKeys = new Set(parseEnvFile(envContent).map(e => e.key));
  }

  const missing = [...exampleKeys].filter(k => !envKeys.has(k));
  const extra = [...envKeys].filter(k => !exampleKeys.has(k));
  const synced = [...exampleKeys].filter(k => envKeys.has(k));

  return { missing, extra, synced, examplePath, envPath };
}
