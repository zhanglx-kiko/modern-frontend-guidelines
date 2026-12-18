import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateHandbook } from './lib/rule-validator.mjs';

if (process.argv.length > 2) {
  console.error('Unknown CLI argument(s). Usage: npm run verify:rules');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const validation = validateHandbook(repoRoot);
if (!validation.valid) {
  console.error(`Rule validation FAILED with ${validation.errors.length} error(s):`);
  for (const err of validation.errors) {
    const idTag = err.ruleId ? ` [${err.ruleId}]` : '';
    const fieldTag = err.field && err.field !== '/' ? ` (${err.field})` : '';
    console.error(`  - ${err.file}${idTag}${fieldTag}: ${err.message}`);
  }
  process.exit(1);
}

const rules = validation.data.rules;
const counts = { 强制: 0, 推荐: 0, 参考: 0 };
for (const r of rules) {
  counts[r.metadata.level] += 1;
}

console.log(
  `✓ Validated ${rules.length} formal rules (强制=${counts['强制']}, 推荐=${counts['推荐']}, 参考=${counts['参考']}), 20 chapters, ${validation.data.sourcesRegistry.sources.length} sources.`
);
