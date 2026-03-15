export interface EnvEntry {
  key: string;
  value: string;
  line: number;
  comment?: string;
  raw: string;
}

export function parseEnvFile(content: string): EnvEntry[] {
  const entries: EnvEntry[] = [];
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    // Boş satır veya comment
    if (!trimmed || trimmed.startsWith('#')) continue;

    // KEY=VALUE parse
    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)/);
    if (!match) continue;

    const key = match[1];
    let value = match[2];

    // Tırnak temizle
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    // Inline comment temizle (tırnaksız değerlerde)
    const commentMatch = value.match(/\s+#\s/);
    let comment: string | undefined;
    if (commentMatch && !match[2].startsWith('"') && !match[2].startsWith("'")) {
      comment = value.slice(commentMatch.index! + commentMatch[0].length);
      value = value.slice(0, commentMatch.index);
    }

    entries.push({ key, value, line: i + 1, comment, raw });
  }

  return entries;
}

export function parseEnvFileToMap(content: string): Map<string, string> {
  const entries = parseEnvFile(content);
  return new Map(entries.map(e => [e.key, e.value]));
}
