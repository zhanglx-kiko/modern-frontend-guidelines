import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const checkOnly = args.length === 1 && args[0] === '--check';
if (args.length && !checkOnly) {
  console.error('Unknown CLI argument(s). Usage: node scripts/generate.mjs [--check]');
  process.exit(1);
}

// 非法参数不应触发规则解析或初始化生成器。
const { validateHandbook } = await import('./lib/rule-validator.mjs');
const { buildExpectedArtifacts, checkGeneratedArtifacts, writeGeneratedArtifacts } =
  await import('./lib/generator-core.mjs');
const validation = validateHandbook(repoRoot);
if (!validation.valid) {
  console.error(`Handbook validation FAILED with ${validation.errors.length} error(s):`);
  for (const err of validation.errors) {
    const idTag = err.ruleId ? ` [${err.ruleId}]` : '';
    console.error(`  - ${err.file}${idTag}: ${err.message}`);
  }
  process.exit(1);
}

const expectedFiles = buildExpectedArtifacts(validation.data);

if (checkOnly) {
  const result = checkGeneratedArtifacts(repoRoot, expectedFiles);
  if (!result.inSync) {
    console.error(`Generated artifacts check FAILED with ${result.issues.length} issue(s):`);
    for (const issue of result.issues) {
      console.error(`  - [${issue.type}] ${issue.file}: ${issue.message}`);
    }
    console.error('Run `npm run generate` to regenerate derived artifacts from handbook/.');
    process.exit(1);
  }
  console.log(
    `✓ Verified ${expectedFiles.size} derived artifacts match handbook SSoT (no-write check).`
  );
  process.exit(0);
}

writeGeneratedArtifacts(repoRoot, expectedFiles);
console.log(`✓ Generated ${expectedFiles.size} deterministic derived artifacts from handbook/.`);
