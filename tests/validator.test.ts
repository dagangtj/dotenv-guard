import { describe, it, expect } from 'vitest';
import { validate, inferRules, ValidationRule } from '../src/core/validator.js';

describe('validate', () => {
  it('should pass valid string values', () => {
    const errors = validate(
      { NAME: 'hello' },
      [{ key: 'NAME', type: 'string', required: true }]
    );
    expect(errors).toHaveLength(0);
  });

  it('should fail when required variable is missing', () => {
    const errors = validate(
      {},
      [{ key: 'API_KEY', required: true }]
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toContain('required');
  });

  it('should pass when optional variable is missing', () => {
    const errors = validate(
      {},
      [{ key: 'OPTIONAL_VAR', required: false }]
    );
    expect(errors).toHaveLength(0);
  });

  it('should validate number type', () => {
    const rules: ValidationRule[] = [{ key: 'COUNT', type: 'number' }];
    expect(validate({ COUNT: '42' }, rules)).toHaveLength(0);
    expect(validate({ COUNT: 'abc' }, rules)).toHaveLength(1);
  });

  it('should validate number min/max', () => {
    const rules: ValidationRule[] = [{ key: 'N', type: 'number', min: 1, max: 100 }];
    expect(validate({ N: '50' }, rules)).toHaveLength(0);
    expect(validate({ N: '0' }, rules)).toHaveLength(1);
    expect(validate({ N: '101' }, rules)).toHaveLength(1);
  });

  it('should validate boolean type', () => {
    const rules: ValidationRule[] = [{ key: 'DEBUG', type: 'boolean' }];
    expect(validate({ DEBUG: 'true' }, rules)).toHaveLength(0);
    expect(validate({ DEBUG: 'false' }, rules)).toHaveLength(0);
    expect(validate({ DEBUG: '1' }, rules)).toHaveLength(0);
    expect(validate({ DEBUG: '0' }, rules)).toHaveLength(0);
    expect(validate({ DEBUG: 'yes' }, rules)).toHaveLength(0);
    expect(validate({ DEBUG: 'no' }, rules)).toHaveLength(0);
    expect(validate({ DEBUG: 'maybe' }, rules)).toHaveLength(1);
  });

  it('should validate URL type', () => {
    const rules: ValidationRule[] = [{ key: 'URL', type: 'url' }];
    expect(validate({ URL: 'https://example.com' }, rules)).toHaveLength(0);
    expect(validate({ URL: 'not-a-url' }, rules)).toHaveLength(1);
  });

  it('should validate email type', () => {
    const rules: ValidationRule[] = [{ key: 'EMAIL', type: 'email' }];
    expect(validate({ EMAIL: 'user@example.com' }, rules)).toHaveLength(0);
    expect(validate({ EMAIL: 'not-an-email' }, rules)).toHaveLength(1);
  });

  it('should validate port type', () => {
    const rules: ValidationRule[] = [{ key: 'PORT', type: 'port' }];
    expect(validate({ PORT: '3000' }, rules)).toHaveLength(0);
    expect(validate({ PORT: '0' }, rules)).toHaveLength(1);
    expect(validate({ PORT: '65536' }, rules)).toHaveLength(1);
    expect(validate({ PORT: 'abc' }, rules)).toHaveLength(1);
  });

  it('should validate enum type', () => {
    const rules: ValidationRule[] = [
      { key: 'NODE_ENV', type: 'enum', enum: ['development', 'staging', 'production'] }
    ];
    expect(validate({ NODE_ENV: 'development' }, rules)).toHaveLength(0);
    expect(validate({ NODE_ENV: 'invalid' }, rules)).toHaveLength(1);
  });

  it('should validate custom pattern', () => {
    const rules: ValidationRule[] = [
      { key: 'CODE', pattern: /^[A-Z]{3}-\d{3}$/ }
    ];
    expect(validate({ CODE: 'ABC-123' }, rules)).toHaveLength(0);
    expect(validate({ CODE: 'abc-123' }, rules)).toHaveLength(1);
  });
});

describe('inferRules', () => {
  it('should infer type from comment hint', () => {
    const rules = inferRules('DATABASE_URL=postgresql://... # type:url');
    expect(rules[0].type).toBe('url');
  });

  it('should infer optional from comment', () => {
    const rules = inferRules('REDIS_URL= # type:url optional');
    expect(rules[0].required).toBe(false);
  });

  it('should infer enum from comment', () => {
    const rules = inferRules('NODE_ENV=development # enum:development,staging,production');
    expect(rules[0].type).toBe('enum');
    expect(rules[0].enum).toEqual(['development', 'staging', 'production']);
  });

  it('should infer URL type from value pattern', () => {
    const rules = inferRules('API_URL=https://api.example.com');
    expect(rules[0].type).toBe('url');
  });

  it('should infer port type from key name and numeric value', () => {
    const rules = inferRules('SERVER_PORT=3000');
    expect(rules[0].type).toBe('port');
  });

  it('should infer boolean type from value', () => {
    const rules = inferRules('DEBUG=true');
    expect(rules[0].type).toBe('boolean');
  });

  it('should infer number type from numeric value', () => {
    const rules = inferRules('MAX_RETRIES=5');
    expect(rules[0].type).toBe('number');
  });
});
