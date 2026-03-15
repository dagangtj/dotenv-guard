import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeFileSync, readFileSync, mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';
import { generateExample, ensureGitignore } from '../src/core/generator.js';

const TEST_DIR = join(process.cwd(), '.test-gen-tmp');

beforeEach(() => {
  mkdirSync(TEST_DIR, { recursive: true });
});

afterEach(() => {
  if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true, force: true });
});

describe('generateExample', () => {
  it('should create .env.example from .env', () => {
    const envPath = join(TEST_DIR, '.env');
    const outPath = join(TEST_DIR, '.env.example');
    writeFileSync(envPath, 'DB_HOST=localhost\nDB_PORT=5432\nDEBUG=true');

    generateExample(envPath, outPath);
    const content = readFileSync(outPath, 'utf-8');

    expect(content).toContain('DB_HOST=');
    expect(content).toContain('DB_PORT=');
    expect(content).toContain('DEBUG=');
    expect(content).not.toContain('localhost');
  });

  it('should mask URL values with placeholder', () => {
    const envPath = join(TEST_DIR, '.env');
    const outPath = join(TEST_DIR, '.env.example');
    writeFileSync(envPath, 'API_URL=https://api.example.com/v1');

    generateExample(envPath, outPath);
    const content = readFileSync(outPath, 'utf-8');

    expect(content).toContain('https://...');
    expect(content).toContain('type:url');
    expect(content).not.toContain('api.example.com');
  });

  it('should add type:boolean hint for boolean values', () => {
    const envPath = join(TEST_DIR, '.env');
    const outPath = join(TEST_DIR, '.env.example');
    writeFileSync(envPath, 'DEBUG=true');

    generateExample(envPath, outPath);
    const content = readFileSync(outPath, 'utf-8');

    expect(content).toContain('type:boolean');
  });

  it('should add type:number hint for numeric values', () => {
    const envPath = join(TEST_DIR, '.env');
    const outPath = join(TEST_DIR, '.env.example');
    writeFileSync(envPath, 'MAX_RETRIES=5');

    generateExample(envPath, outPath);
    const content = readFileSync(outPath, 'utf-8');

    expect(content).toContain('type:number');
  });

  it('should throw when .env does not exist', () => {
    expect(() => generateExample(join(TEST_DIR, '.env.missing'), join(TEST_DIR, '.env.example')))
      .toThrow('not found');
  });

  it('should include header comments', () => {
    const envPath = join(TEST_DIR, '.env');
    const outPath = join(TEST_DIR, '.env.example');
    writeFileSync(envPath, 'KEY=value');

    const output = generateExample(envPath, outPath);
    expect(output).toContain('# Environment Variables');
    expect(output).toContain('# Copy this file');
  });
});

describe('ensureGitignore', () => {
  it('should add .env entries to .gitignore', () => {
    writeFileSync(join(TEST_DIR, '.gitignore'), 'node_modules/\n');
    const updated = ensureGitignore(TEST_DIR);

    expect(updated).toBe(true);
    const content = readFileSync(join(TEST_DIR, '.gitignore'), 'utf-8');
    expect(content).toContain('.env');
    expect(content).toContain('.env.local');
  });

  it('should not duplicate entries', () => {
    writeFileSync(join(TEST_DIR, '.gitignore'), '.env\n.env.local\n.env.*.local\n');
    const updated = ensureGitignore(TEST_DIR);
    expect(updated).toBe(false);
  });

  it('should create .gitignore if it does not exist', () => {
    const updated = ensureGitignore(TEST_DIR);
    expect(updated).toBe(true);
    expect(existsSync(join(TEST_DIR, '.gitignore'))).toBe(true);
  });
});
