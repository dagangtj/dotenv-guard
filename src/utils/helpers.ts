import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

export function resolveFilePath(filePath: string, cwd?: string): string {
  if (filePath.startsWith('/') || filePath.startsWith('\\')) return filePath;
  return resolve(cwd || process.cwd(), filePath);
}

export function readFileSafe(filePath: string): string | null {
  try {
    if (!existsSync(filePath)) return null;
    return readFileSync(filePath, 'utf-8');
  } catch {
    return null;
  }
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural || singular + 's');
}
