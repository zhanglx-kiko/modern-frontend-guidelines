import { FORMAL_PACKAGE_DIRS } from './lib/package-dirs.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildExpectedArtifacts, checkGeneratedArtifacts } from './lib/generator-core.mjs';
import {
  inspectDelivery,
  validateSourceClaims,
  validateAiAndIdeTemplates,
  validatePackagesAndLockfiles
} from './lib/repo-checker.mjs';
import { validateHandbook } from './lib/rule-validator.mjs';
import { verifySkills } from './verify-skills.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

/**
 * 本地只读发布准备检查：
 * - 不执行任何写入、不触碰 git/tag/npm publish/GitHub Release/Pages；
 * - 核对全部正式交付物（含中英文 Cursor 模板与 IDE 模板）的磁盘存在性与 Git 可见性；
 * - 核对六套包与锁文件真实一致性、规则与派生产物零漂移、AI/IDE 模板非空与规则 ID 有效性、离线 Skill 自包含性。
 */
export function checkReleaseReadiness(rootDir = repoRoot) {
  const errors = [];
  const fail = (msg) => errors.push(msg);

  const delivery = inspectDelivery(rootDir, fail);
  if (!delivery) return { passed: false, errors };
  const { usedGit, visibleSet } = delivery;

  // 核对规则与派生零漂移
  const handbook = validateHandbook(rootDir);
  let expectedVersion = '0.1.0';
  if (!handbook.valid) {
    fail(`[Handbook] validateHandbook failed with ${handbook.errors.length} error(s)`);
  } else {
    expectedVersion = handbook.data.handbookVersion;
    validateSourceClaims(rootDir, handbook.data.sourcesRegistry.sources, fail);
    const expected = buildExpectedArtifacts(handbook.data);
    const drift = checkGeneratedArtifacts(rootDir, expected);
    if (!drift.inSync) {
      fail(`[Generated] ${drift.issues.length} derived artifact drift issue(s) detected`);
    }
    for (const rel of expected.keys()) {
      if (usedGit && !visibleSet.has(rel)) {
        fail(`[Git] Generated deliverable "${rel}" is ignored by Git`);
      }
    }
    const formalRuleIds = new Set(handbook.data.rules.map((r) => r.metadata.id));
    validateAiAndIdeTemplates(rootDir, formalRuleIds, { usedGit, visibleSet }, fail);
  }

  // 核对根目录及全部 5 个隔离 sub-projects 的 package.json + package-lock.json 元数据与依赖一致性
  validatePackagesAndLockfiles(rootDir, expectedVersion, { usedGit, visibleSet }, fail);

  // 核对离线 Skill 自包含性
  const skillRes = verifySkills(rootDir);
  if (!skillRes.ok) {
    for (const err of skillRes.errors) {
      fail(`[Skill] ${err}`);
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    packageCount: FORMAL_PACKAGE_DIRS.length,
    version: expectedVersion,
    usedGit
  };
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const extraArgs = process.argv.slice(2);
  if (extraArgs.length > 0) {
    console.error(
      `Unknown CLI argument(s): ${extraArgs.join(' ')}. Usage: npm run verify:release-readiness`
    );
    process.exit(1);
  }
  const result = checkReleaseReadiness(repoRoot);
  if (!result.passed) {
    console.error(`Release readiness check FAILED with ${result.errors.length} issue(s):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `✓ Local read-only release readiness check PASSED (${result.usedGit ? 'Git visibility verified' : 'archive: disk only, no Git visibility check'}, ${result.packageCount} packages/lockfiles, Apache-2.0, v${result.version}, 0 generated drift, AI/IDE templates & offline skill verified).`
  );
}
