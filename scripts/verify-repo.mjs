import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyRepository } from './lib/repo-checker.mjs';

if (process.argv.length > 2) {
  console.error('Unknown CLI argument(s). Usage: npm run verify:repo');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const result = verifyRepository(repoRoot);

if (!result.passed) {
  console.error(`Repository verification FAILED with ${result.errors.length} error(s):`);
  for (const err of result.errors) {
    console.error(`  ✗ ${err}`);
  }
  process.exit(1);
}

console.log(
  `✓ Repository verification PASSED (${result.usedGit ? 'Git visibility verified' : 'archive: disk only, no Git visibility check'}, ${result.stats.checkedTextFiles} text files checked, ${result.stats.activeRules} formal rules aligned, ${result.stats.totalLinksChecked} markdown links verified).`
);
