import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFileSync, mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { syncCheck } from '../src/core/sync.js';

const TEST_DIR = join(process.cwd(), '.test-sync-tmp');

beforeEach(() => {
  mkdirSync(TEST_DIR, { recursive: true });
});

afterEach(() => {
  if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true, force: true });
});

describe('syncCheck', () => {
  it('should detect missing variables', () => {
    const envPath = join(TEST_DIR, '.env');
    const examplePath = join(TEST_DIR, '.env.example');
    writeFileSync(examplePath, 'A=1\nB=2\nC=3');
    writeFileSync(envPath, 'A=1');

    const result = syncCheck(envPath, examplePath);
    expect(result.missing).toEqual(['B', 'C']);
    expect(result.synced).toEqual(['A']);
  });

  it('should detect extra variables', () => {
    const envPath = join(TEST_DIR, '.env');
    const examplePath = join(TEST_DIR, '.env.example');
    writeFileSync(examplePath, 'A=1');
    writeFileSync(envPath, 'A=1\nEXTRA=yes');

    const result = syncCheck(envPath, examplePath);
    expect(result.extra).toEqual(['EXTRA']);
  });

  it('should report full sync when all vars match', () => {
    const envPath = join(TEST_DIR, '.env');
    const examplePath = join(TEST_DIR, '.env.example');
    writeFileSync(examplePath, 'A=1\nB=2');
    writeFileSync(envPath, 'A=hello\nB=world');

    const result = syncCheck(envPath, examplePath);
    expect(result.missing).toEqual([]);
    expect(result.extra).toEqual([]);
    expect(result.synced).toEqual(['A', 'B']);
  });

  it('should throw error when .env.example is missing', () => {
    const envPath = join(TEST_DIR, '.env');
    const examplePath = join(TEST_DIR, '.env.example.nonexistent');
    writeFileSync(envPath, 'A=1');

    expect(() => syncCheck(envPath, examplePath)).toThrow('not found');
  });

  it('should treat all keys as missing when .env does not exist', () => {
    const envPath = join(TEST_DIR, '.env.nonexistent');
    const examplePath = join(TEST_DIR, '.env.example');
    writeFileSync(examplePath, 'A=1\nB=2\nC=3');

    const result = syncCheck(envPath, examplePath);
    expect(result.missing).toEqual(['A', 'B', 'C']);
    expect(result.synced).toEqual([]);
  });

  it('should handle empty .env.example', () => {
    const envPath = join(TEST_DIR, '.env');
    const examplePath = join(TEST_DIR, '.env.example');
    writeFileSync(examplePath, '# just comments\n');
    writeFileSync(envPath, 'A=1');

    const result = syncCheck(envPath, examplePath);
    expect(result.missing).toEqual([]);
    expect(result.extra).toEqual(['A']);
  });
});
