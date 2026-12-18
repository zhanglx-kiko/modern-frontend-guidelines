import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyLintFixtures } from './lib/fixture-verifier.mjs';

if (process.argv.length > 2) {
  console.error('Unknown CLI argument(s). Usage: npm run verify:fixtures');
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const result = await verifyLintFixtures({ repoRoot });

for (const item of result.prodReports) {
  const typeTag = item.typeInfoVerified ? ' [type-checked]' : '';
  const scopeTag = item.scope ? ` [scope=${item.scope}]` : '';
  console.log(
    `  ✓ [prod-config] ${item.ruleId}${scopeTag} (${item.tool}:${item.ruleKey}${typeTag}) on ${item.targetPath} -> severity=${item.severity}, probeHits=${item.probeMatchedCount}`
  );
}

for (const item of result.defaultCompliantCssReports ?? []) {
  console.log(
    `  ✓ [default-stylelint] ${item.file} -> ignored=${item.ignored}, warnings=${item.warningCount}`
  );
}

for (const item of result.reports) {
  const typeTag = item.typeInfoVerified ? ' [type-checked]' : '';
  console.log(
    `  ✓ [${item.expectation}] ${item.id} (${item.tool}:${item.expectedRule}${typeTag}) -> actual=${item.actualCount}, expected=${item.expectedCount}, extra=${item.extraCount}`
  );
}

if (!result.passed) {
  console.error(`\nFixture verification FAILED with ${result.failures.length} error(s):`);
  for (const err of result.failures) {
    console.error(`  ✗ ${err}`);
  }
  process.exit(1);
}

console.log(
  `✓ Verified ${result.prodReports.length} production target path(s) and ${result.reports.length} paired lint fixture(s) with structured diagnostics.`
);
