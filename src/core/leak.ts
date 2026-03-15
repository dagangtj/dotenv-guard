import { execSync } from 'child_process';
import { readFileSync, existsSync, mkdirSync, writeFileSync, chmodSync } from 'fs';

export interface LeakResult {
  leaks: LeakEntry[];
  gitignoreHasEnv: boolean;
  preCommitHookInstalled: boolean;
}

export interface LeakEntry {
  file: string;
  line: number;
  key: string;
  severity: 'high' | 'medium' | 'low';
}

// Hassas key pattern'leri
const SENSITIVE_PATTERNS = [
  /API[_-]?KEY/i,
  /SECRET/i,
  /PASSWORD/i,
  /TOKEN/i,
  /PRIVATE[_-]?KEY/i,
  /DATABASE[_-]?URL/i,
  /MONGO[_-]?URI/i,
  /REDIS[_-]?URL/i,
  /AWS[_-]?ACCESS/i,
  /STRIPE/i,
  /SENDGRID/i,
  /TWILIO/i,
  /ANTHROPIC/i,
  /OPENAI/i,
];

export function checkLeaks(dir: string = '.'): LeakResult {
  const leaks: LeakEntry[] = [];

  // .gitignore kontrolü
  let gitignoreHasEnv = false;
  const gitignorePath = `${dir}/.gitignore`;
  if (existsSync(gitignorePath)) {
    const content = readFileSync(gitignorePath, 'utf-8');
    gitignoreHasEnv = content.split('\n').some(line =>
      line.trim() === '.env' || line.trim() === '.env*' || line.trim() === '.env.local'
    );
  }

  // Git tracked files'da .env var mı?
  try {
    const tracked = execSync('git ls-files', { cwd: dir, encoding: 'utf-8' });
    const envFiles = tracked.split('\n').filter(f =>
      f.match(/^\.env($|\.)/) && !f.endsWith('.example') && !f.endsWith('.template')
    );

    for (const file of envFiles) {
      const content = readFileSync(`${dir}/${file}`, 'utf-8');
      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const match = lines[i].match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)/);
        if (match && match[2].trim().length > 0) {
          const key = match[1];
          const severity = SENSITIVE_PATTERNS.some(p => p.test(key)) ? 'high' : 'medium';
          leaks.push({ file, line: i + 1, key, severity });
        }
      }
    }
  } catch {
    // git yoksa veya git repo değilse skip
  }

  // Pre-commit hook var mı?
  let preCommitHookInstalled = false;
  const hookPath = `${dir}/.git/hooks/pre-commit`;
  if (existsSync(hookPath)) {
    const hookContent = readFileSync(hookPath, 'utf-8');
    preCommitHookInstalled = hookContent.includes('dotenv-guard');
  }

  return { leaks, gitignoreHasEnv, preCommitHookInstalled };
}

// Pre-commit hook oluştur
export function installPreCommitHook(dir: string = '.'): void {
  const hookDir = `${dir}/.git/hooks`;
  const hookPath = `${hookDir}/pre-commit`;

  const hookScript = `#!/bin/sh
# dotenv-guard pre-commit hook — prevent .env leaks
# Installed by: npx dotenv-guard install-hook

ENV_FILES=$(git diff --cached --name-only | grep -E '^\\.env' | grep -v '\\.example$' | grep -v '\\.template$')

if [ -n "$ENV_FILES" ]; then
  echo ""
  echo "\\033[31m✖ dotenv-guard: Blocked commit — .env file(s) detected:\\033[0m"
  echo ""
  for f in $ENV_FILES; do
    echo "  \\033[33m→ $f\\033[0m"
  done
  echo ""
  echo "  Remove with: git reset HEAD <file>"
  echo "  Or force commit: git commit --no-verify"
  echo ""
  exit 1
fi
`;

  mkdirSync(hookDir, { recursive: true });
  writeFileSync(hookPath, hookScript, 'utf-8');
  try {
    chmodSync(hookPath, '755');
  } catch {
    // Windows'ta chmod çalışmayabilir
  }
}
