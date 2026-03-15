import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'fs';
import { parseEnvFile } from './parser.js';

// .env'den .env.example oluştur (değerleri maskele)
export function generateExample(envPath: string = '.env', outputPath: string = '.env.example'): string {
  if (!existsSync(envPath)) throw new Error(`${envPath} not found`);

  const content = readFileSync(envPath, 'utf-8');
  const entries = parseEnvFile(content);

  const lines: string[] = ['# Environment Variables', '# Copy this file to .env and fill in the values', ''];

  for (const entry of entries) {
    // Değeri maskele ama tip hint'i bırak
    let placeholder = '';
    if (entry.value.match(/^https?:\/\//)) placeholder = 'https://... # type:url';
    else if (entry.value.match(/^\d+$/)) placeholder = '0 # type:number';
    else if (entry.value.match(/^(true|false)$/i)) placeholder = 'false # type:boolean';
    else placeholder = '# type:string';

    lines.push(`${entry.key}=${placeholder}`);
  }

  const output = lines.join('\n') + '\n';
  writeFileSync(outputPath, output, 'utf-8');
  return output;
}

// .gitignore'a .env ekle
export function ensureGitignore(dir: string = '.'): boolean {
  const gitignorePath = `${dir}/.gitignore`;
  const envEntries = ['.env', '.env.local', '.env.*.local'];

  let content = '';
  if (existsSync(gitignorePath)) {
    content = readFileSync(gitignorePath, 'utf-8');
  }

  const lines = content.split('\n');
  const toAdd = envEntries.filter(e => !lines.some(l => l.trim() === e));

  if (toAdd.length > 0) {
    const addition = '\n# Environment variables\n' + toAdd.join('\n') + '\n';
    appendFileSync(gitignorePath, addition, 'utf-8');
    return true;
  }

  return false;
}
