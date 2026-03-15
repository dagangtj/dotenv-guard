export type EnvType = 'string' | 'number' | 'boolean' | 'url' | 'email' | 'port' | 'enum';

export interface ValidationRule {
  key: string;
  type?: EnvType;
  required?: boolean;
  enum?: string[];
  pattern?: RegExp;
  min?: number;
  max?: number;
}

export interface ValidationError {
  key: string;
  message: string;
  value?: string;
}

export function validate(
  env: Record<string, string | undefined>,
  rules: ValidationRule[]
): ValidationError[] {
  const errors: ValidationError[] = [];

  for (const rule of rules) {
    const value = env[rule.key];

    // Required check
    if (rule.required !== false && (value === undefined || value === '')) {
      errors.push({ key: rule.key, message: 'is required but missing or empty' });
      continue;
    }

    if (value === undefined || value === '') continue;

    // Type checks
    switch (rule.type) {
      case 'number': {
        const num = Number(value);
        if (isNaN(num)) {
          errors.push({ key: rule.key, value, message: `must be a number, got "${value}"` });
        } else {
          if (rule.min !== undefined && num < rule.min)
            errors.push({ key: rule.key, value, message: `must be >= ${rule.min}` });
          if (rule.max !== undefined && num > rule.max)
            errors.push({ key: rule.key, value, message: `must be <= ${rule.max}` });
        }
        break;
      }
      case 'boolean':
        if (!['true', 'false', '1', '0', 'yes', 'no'].includes(value.toLowerCase()))
          errors.push({ key: rule.key, value, message: 'must be a boolean (true/false/1/0/yes/no)' });
        break;
      case 'url':
        try { new URL(value); }
        catch { errors.push({ key: rule.key, value, message: 'must be a valid URL' }); }
        break;
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
          errors.push({ key: rule.key, value, message: 'must be a valid email' });
        break;
      case 'port': {
        const port = Number(value);
        if (isNaN(port) || port < 1 || port > 65535)
          errors.push({ key: rule.key, value, message: 'must be a valid port (1-65535)' });
        break;
      }
      case 'enum':
        if (rule.enum && !rule.enum.includes(value))
          errors.push({ key: rule.key, value, message: `must be one of: ${rule.enum.join(', ')}` });
        break;
    }

    // Custom pattern
    if (rule.pattern && !rule.pattern.test(value))
      errors.push({ key: rule.key, value, message: `does not match required pattern` });
  }

  return errors;
}

// .env.example'dan otomatik rule çıkar (comment'lerdeki type hint'lerden)
export function inferRules(exampleContent: string): ValidationRule[] {
  const lines = exampleContent.split('\n');
  const rules: ValidationRule[] = [];

  for (const line of lines) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)/);
    if (!match) continue;

    const key = match[1];
    const rest = match[2];
    const rule: ValidationRule = { key, required: true };

    // Comment'ten type hint çıkar
    const commentMatch = rest.match(/#\s*type:\s*(\w+)/i);
    if (commentMatch) {
      rule.type = commentMatch[1].toLowerCase() as EnvType;
    }

    // Comment'ten required hint
    if (rest.match(/#.*optional/i)) {
      rule.required = false;
    }

    // Comment'ten enum hint: # enum:development,staging,production
    const enumMatch = rest.match(/#\s*enum:\s*([^\s]+)/i);
    if (enumMatch) {
      rule.type = 'enum';
      rule.enum = enumMatch[1].split(',');
    }

    // Value'dan type tahmin et
    if (!rule.type) {
      const value = rest.split('#')[0].trim().replace(/^["']|["']$/g, '');
      if (value.match(/^https?:\/\//)) rule.type = 'url';
      else if (value.match(/^\d+$/) && key.match(/PORT/i)) rule.type = 'port';
      else if (value.match(/^(true|false)$/i)) rule.type = 'boolean';
      else if (value.match(/^\d+$/)) rule.type = 'number';
    }

    rules.push(rule);
  }

  return rules;
}
