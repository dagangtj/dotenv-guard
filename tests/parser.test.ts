import { describe, it, expect } from 'vitest';
import { parseEnvFile, parseEnvFileToMap } from '../src/core/parser.js';

describe('parseEnvFile', () => {
  it('should parse simple KEY=VALUE pairs', () => {
    const content = 'DB_HOST=localhost\nDB_PORT=5432';
    const entries = parseEnvFile(content);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ key: 'DB_HOST', value: 'localhost', line: 1 });
    expect(entries[1]).toMatchObject({ key: 'DB_PORT', value: '5432', line: 2 });
  });

  it('should handle double-quoted values', () => {
    const content = 'NAME="hello world"';
    const entries = parseEnvFile(content);
    expect(entries[0].value).toBe('hello world');
  });

  it('should handle single-quoted values', () => {
    const content = "NAME='hello world'";
    const entries = parseEnvFile(content);
    expect(entries[0].value).toBe('hello world');
  });

  it('should skip empty lines and comments', () => {
    const content = '# This is a comment\n\nKEY=value\n\n# Another comment';
    const entries = parseEnvFile(content);
    expect(entries).toHaveLength(1);
    expect(entries[0].key).toBe('KEY');
  });

  it('should handle inline comments on unquoted values', () => {
    const content = 'PORT=3000 # server port';
    const entries = parseEnvFile(content);
    expect(entries[0].value).toBe('3000');
    expect(entries[0].comment).toBe('server port');
  });

  it('should handle values with equals signs', () => {
    const content = 'DATABASE_URL=postgresql://user:pass@host:5432/db?schema=public';
    const entries = parseEnvFile(content);
    expect(entries[0].value).toBe('postgresql://user:pass@host:5432/db?schema=public');
  });

  it('should handle empty values', () => {
    const content = 'EMPTY=';
    const entries = parseEnvFile(content);
    expect(entries[0].value).toBe('');
  });

  it('should handle values with spaces around equals', () => {
    const content = 'KEY = value';
    const entries = parseEnvFile(content);
    expect(entries[0]).toMatchObject({ key: 'KEY', value: 'value' });
  });

  it('should track correct line numbers', () => {
    const content = '# comment\n\nFIRST=1\n\nSECOND=2';
    const entries = parseEnvFile(content);
    expect(entries[0].line).toBe(3);
    expect(entries[1].line).toBe(5);
  });

  it('should skip invalid lines gracefully', () => {
    const content = 'VALID=yes\n123INVALID=no\n-ALSO_INVALID=no\nALSO_VALID=yes';
    const entries = parseEnvFile(content);
    expect(entries).toHaveLength(2);
    expect(entries[0].key).toBe('VALID');
    expect(entries[1].key).toBe('ALSO_VALID');
  });
});

describe('parseEnvFileToMap', () => {
  it('should return a Map of key-value pairs', () => {
    const content = 'A=1\nB=2\nC=3';
    const map = parseEnvFileToMap(content);
    expect(map.size).toBe(3);
    expect(map.get('A')).toBe('1');
    expect(map.get('B')).toBe('2');
    expect(map.get('C')).toBe('3');
  });
});
