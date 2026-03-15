// Bu dosya import edildiğinde otomatik olarak .env kontrolü yapar
// Kullanım: import 'dotenv-guard/auto';

import { syncCheck } from './core/sync.js';
import { red, yellow, bold } from './utils/colors.js';

try {
  const result = syncCheck();

  if (result.missing.length > 0) {
    console.error('');
    console.error(red(bold('  ✖ dotenv-guard: Missing environment variables')));
    console.error('');
    for (const key of result.missing) {
      console.error(yellow(`    → ${key}`));
    }
    console.error('');
    console.error(`  These variables are in ${result.examplePath} but missing from ${result.envPath}`);
    console.error(`  Run: ${bold('dotenv-guard sync')} to see details`);
    console.error('');
    process.exit(1);
  }
} catch (err: any) {
  // .env.example yoksa sessizce geç (her projede olmayabilir)
  if (!err.message.includes('not found')) {
    console.warn(yellow(`  ⚠ dotenv-guard: ${err.message}`));
  }
}
