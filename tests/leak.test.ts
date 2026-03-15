import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFileSync, mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { checkLeaks } from '../src/core/leak.js';

const TEST_DIR = join(process.cwd(), '.test-leak-tmp');

beforeEach(() => {
  mkdirSync(TEST_DIR, { recursive: true });
});

afterEach(() => {
  if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true, force: true });
});

describe('checkLeaks', () => {
  it('should detect .gitignore missing .env', () => {
    writeFileSync(join(TEST_DIR, '.gitignore'), 'node_modules/\ndist/\n');
    const result = checkLeaks(TEST_DIR);
    expect(result.gitignoreHasEnv).toBe(false);
  });

  it('should detect .gitignore including .env', () => {
    writeFileSync(join(TEST_DIR, '.gitignore'), 'node_modules/\n.env\ndist/\n');
    const result = checkLeaks(TEST_DIR);
    expect(result.gitignoreHasEnv).toBe(true);
  });

  it('should detect .gitignore with .env* wildcard', () => {
    writeFileSync(join(TEST_DIR, '.gitignore'), '.env*\n');
    const result = checkLeaks(TEST_DIR);
    expect(result.gitignoreHasEnv).toBe(true);
  });

  it('should report no pre-commit hook when .git/hooks missing', () => {
    const result = checkLeaks(TEST_DIR);
    expect(result.preCommitHookInstalled).toBe(false);
  });

  it('should detect pre-commit hook with dotenv-guard', () => {
    const hooksDir = join(TEST_DIR, '.git', 'hooks');
    mkdirSync(hooksDir, { recursive: true });
    writeFileSync(join(hooksDir, 'pre-commit'), '#!/bin/sh\n# dotenv-guard hook\nexit 0');
    const result = checkLeaks(TEST_DIR);
    expect(result.preCommitHookInstalled).toBe(true);
  });

  it('should handle non-git directory gracefully', () => {
    const result = checkLeaks(TEST_DIR);
    expect(result.leaks).toEqual([]);
  });
});
