import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createEslintConfig } from '../../eslint.config.mjs';
import {
  parseRuleDetailDocument,
  parseRuleIndexDocument
} from '../../examples/rule-explorer/src/contracts.js';
import { checkReleaseReadiness } from '../../scripts/check-release-readiness.mjs';
import { verifyLintFixtures } from '../../scripts/lib/fixture-verifier.mjs';
import {
  buildExpectedArtifacts,
  checkGeneratedArtifacts,
  writeGeneratedArtifacts
} from '../../scripts/lib/generator-core.mjs';
import { verifyRepository, validateSourceClaims } from '../../scripts/lib/repo-checker.mjs';
import { validateHandbook } from '../../scripts/lib/rule-validator.mjs';
import { createStylelintConfig } from '../../stylelint.config.mjs';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const tempDirs: string[] = [];

function createTempHandbookCopy(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-rule-test-'));
  tempDirs.push(dir);
  fs.cpSync(path.join(repoRoot, 'handbook'), path.join(dir, 'handbook'), { recursive: true });
  fs.cpSync(path.join(repoRoot, 'schemas'), path.join(dir, 'schemas'), { recursive: true });
  return dir;
}

async function createTempRepoCopy(): Promise<string> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-repo-test-'));
  tempDirs.push(dir);

  for (const entry of [
    'LICENSE',
    'README.md',
    'README_EN.md',
    'CHANGELOG.md',
    'AGENTS.md',
    'CONTRIBUTING.md',
    '.gitignore',
    '.editorconfig',
    '.gitattributes',
    '.prettierignore',
    'prettier.config.mjs',
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    'tsconfig.app.json',
    'tsconfig.node.json',
    'tsconfig.fixtures.json',
    'eslint.config.mjs',
    'stylelint.config.mjs',
    'vite.config.ts',
    'vitest.config.ts',
    'playwright.config.ts',
    '现代前端开发手册（凌霄版）.md'
  ]) {
    if (fs.existsSync(path.join(repoRoot, entry))) {
      fs.copyFileSync(path.join(repoRoot, entry), path.join(dir, entry));
    }
  }
  const SKIP_DIR_NAMES = new Set([
    'node_modules',
    'dist',
    'build',
    'out-tsc',
    '.next',
    '.nuxt',
    '.output',
    '.nitro',
    '.angular',
    '.svelte-kit',
    'cache'
  ]);
  const directories = [
    'handbook',
    'schemas',
    'generated',
    'fixtures',
    'scripts',
    'examples',
    'tests',
    'ai',
    'downstream',
    'docs',
    'skills',
    'site',
    '.github'
  ];
  // Each tree has a separate destination. Wait for all writes, even on failure, before cleanup.
  const copies = await Promise.allSettled(
    directories.map(async (dirName) => {
      if (fs.existsSync(path.join(repoRoot, dirName))) {
        await fs.promises.cp(path.join(repoRoot, dirName), path.join(dir, dirName), {
          recursive: true,
          filter: (src) => {
            const base = path.basename(src);
            if (SKIP_DIR_NAMES.has(base)) return false;
            if (base === 'next-env.d.ts' || base === 'rules-index.json') return false;
            if (base.endsWith('.tsbuildinfo')) return false;
            return true;
          }
        });
      }
    })
  );
  for (const result of copies) {
    if (result.status === 'rejected') throw result.reason;
  }
  return dir;
}

/**
 * 轻量创建仅包含 handbook + schemas + 被测规则引用文件的临时目录（避免在仅需 checkFileRefs 的单测中重复复制全仓）。
 */
function createLightweightFileRefRepoCopy(): string {
  const dir = createTempHandbookCopy();
  for (const entry of [
    'eslint.config.mjs',
    'stylelint.config.mjs',
    'tsconfig.json',
    'tsconfig.app.json',
    'tsconfig.node.json',
    'tsconfig.fixtures.json'
  ]) {
    if (fs.existsSync(path.join(repoRoot, entry))) {
      fs.copyFileSync(path.join(repoRoot, entry), path.join(dir, entry));
    }
  }
  const refCheck = validateHandbook(repoRoot, { checkFileRefs: false });
  const referencedFiles = new Set<string>([
    'scripts/generate.mjs',
    'scripts/verify-fixtures.mjs',
    'scripts/verify-examples.mjs'
  ]);
  for (const rule of refCheck.data?.rules ?? []) {
    for (const ref of rule.metadata.verification.tests ?? []) referencedFiles.add(ref);
    for (const ref of rule.metadata.verification.fixtures ?? []) referencedFiles.add(ref);
    for (const checker of rule.metadata.verification.checkers ?? []) {
      if (checker.configRef) referencedFiles.add(checker.configRef);
      for (const target of checker.targetPaths ?? []) referencedFiles.add(target);
    }
  }
  for (const relFile of referencedFiles) {
    const src = path.join(repoRoot, relFile);
    if (fs.existsSync(src)) {
      const dst = path.join(dir, relFile);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.cpSync(src, dst, { recursive: true });
    }
  }
  fs.cpSync(path.join(repoRoot, 'fixtures'), path.join(dir, 'fixtures'), { recursive: true });
  return dir;
}

/**
 * 在独立子进程中执行被测副本的 scripts/verify-fixtures.mjs，杜绝 ESM 模块缓存或 ESLint 缓存干扰。
 * 显式清除 TSESTREE_SINGLE_RUN，避免通过环境变量规避单次运行推断问题（A）。
 */
function runFixtureVerifierSubprocess(
  targetRepoDir: string,
  envOverrides: Record<string, string | undefined> = {}
) {
  // 链接主仓 node_modules（仅只读解析依赖，不修改主仓）；
  // 子项目检查器（angular-eslint / eslint-plugin-svelte）由 verify:fixtures 用
  // 子项目自己的配置真跑，子项目 node_modules 也须一并链接。
  for (const rel of [
    'node_modules',
    'examples/angular/node_modules',
    'examples/svelte-kit/node_modules'
  ]) {
    const linkPath = path.join(targetRepoDir, rel);
    if (!fs.existsSync(linkPath)) {
      fs.mkdirSync(path.dirname(linkPath), { recursive: true });
      fs.symlinkSync(path.join(repoRoot, rel), linkPath, 'junction');
    }
  }
  const childEnv: NodeJS.ProcessEnv = { ...process.env };
  delete childEnv.TSESTREE_SINGLE_RUN;
  for (const [key, val] of Object.entries(envOverrides)) {
    if (val === undefined) {
      delete childEnv[key];
    } else {
      childEnv[key] = val;
    }
  }
  return spawnSync(process.execPath, [path.join(targetRepoDir, 'scripts/verify-fixtures.mjs')], {
    cwd: targetRepoDir,
    env: childEnv,
    encoding: 'utf8'
  });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      const nmLink = path.join(dir, 'node_modules');
      if (fs.existsSync(nmLink)) {
        fs.unlinkSync(nmLink);
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('Handbook SSoT validation, R6 ownership/diagnostics, R8 stats/license, and drift tests', () => {
  it('validates the live handbook rules with all core anchor IDs and consistent level distribution', () => {
    const result = validateHandbook(repoRoot);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    const rules = result.data?.rules ?? [];
    expect(rules.length).toBeGreaterThanOrEqual(11);

    const ids = new Set(rules.map((r: { metadata: { id: string } }) => r.metadata.id));
    for (const coreId of [
      'FE-HTML-001',
      'FE-CSS-001',
      'FE-JS-001',
      'FE-TS-001',
      'FE-API-001',
      'FE-ASYNC-001',
      'FE-UX-001',
      'FE-A11Y-001',
      'FE-A11Y-002',
      'FE-TEST-001',
      'FE-AGT-001'
    ]) {
      expect(ids.has(coreId), `Core anchor rule ${coreId} must remain active`).toBe(true);
    }

    const levels = { 强制: 0, 推荐: 0, 参考: 0 };
    for (const r of rules) {
      levels[r.metadata.level as '强制' | '推荐' | '参考'] += 1;
    }
    expect(levels['强制'] + levels['推荐'] + levels['参考']).toBe(rules.length);
    expect(levels['强制']).toBeGreaterThanOrEqual(9);
    expect(levels['推荐']).toBeGreaterThanOrEqual(1);
    expect(levels['参考']).toBeGreaterThanOrEqual(1);
  });

  it('produces byte-identical outputs across repeated runs and detects missing, drifted, and extra artifacts without writing', () => {
    const tmpDir = createTempHandbookCopy();
    const validation = validateHandbook(tmpDir, { checkFileRefs: false });
    expect(validation.valid).toBe(true);

    const first = buildExpectedArtifacts(validation.data);
    const second = buildExpectedArtifacts(validation.data);
    expect([...first.keys()]).toEqual([...second.keys()]);
    for (const [key, value] of first.entries()) {
      expect(second.get(key)).toBe(value);
    }

    writeGeneratedArtifacts(tmpDir, first);
    expect(checkGeneratedArtifacts(tmpDir, first).inSync).toBe(true);

    const indexPath = path.join(tmpDir, 'generated/explorer/index.json');
    const driftedContent = `${fs.readFileSync(indexPath, 'utf8')}\n`;
    fs.writeFileSync(indexPath, driftedContent, 'utf8');

    const driftCheck = checkGeneratedArtifacts(tmpDir, first);
    expect(driftCheck.inSync).toBe(false);
    expect(
      driftCheck.issues.some(
        (i) => i.type === 'drifted' && i.file === 'generated/explorer/index.json'
      )
    ).toBe(true);
    expect(fs.readFileSync(indexPath, 'utf8')).toBe(driftedContent);

    fs.unlinkSync(path.join(tmpDir, 'generated/gate-matrix.md'));
    const missingCheck = checkGeneratedArtifacts(tmpDir, first);
    expect(
      missingCheck.issues.some((i) => i.type === 'missing' && i.file === 'generated/gate-matrix.md')
    ).toBe(true);

    fs.writeFileSync(
      path.join(tmpDir, 'generated/explorer/rules/FE-STALE-999.json'),
      '{}\n',
      'utf8'
    );
    const extraCheck = checkGeneratedArtifacts(tmpDir, first);
    expect(
      extraCheck.issues.some(
        (i) => i.type === 'extra' && i.file === 'generated/explorer/rules/FE-STALE-999.json'
      )
    ).toBe(true);
  });

  it('rejects duplicate IDs, unregistered domains, illegal levels, unknown sources/related rules, and retired ID reuse', () => {
    // 1. Duplicate ID
    const dupDir = createTempHandbookCopy();
    fs.copyFileSync(
      path.join(dupDir, 'handbook/rules/html/FE-HTML-001.md'),
      path.join(dupDir, 'handbook/rules/html/FE-HTML-002.md')
    );
    const dupRes = validateHandbook(dupDir, { checkFileRefs: false });
    expect(dupRes.valid).toBe(false);
    expect(dupRes.errors.some((e) => e.message.includes('Duplicate rule ID'))).toBe(true);

    // 2. Unregistered domain & invalid level
    const badDir = createTempHandbookCopy();
    const htmlRulePath = path.join(badDir, 'handbook/rules/html/FE-HTML-001.md');
    const orig = fs.readFileSync(htmlRulePath, 'utf8');
    fs.writeFileSync(
      htmlRulePath,
      orig.replace('domain: HTML', 'domain: UNKNOWNDOM').replace('level: 强制', 'level: 必须'),
      'utf8'
    );
    const badRes = validateHandbook(badDir, { checkFileRefs: false });
    expect(badRes.valid).toBe(false);
    expect(badRes.errors.some((e) => e.message.includes('Unregistered domain'))).toBe(true);
    expect(badRes.errors.some((e) => e.message.includes('/level'))).toBe(true);

    // 3. Invalid source key, unknown related rule, missing code block
    const brokenRefDir = createTempHandbookCopy();
    const jsPath = path.join(brokenRefDir, 'handbook/rules/js/FE-JS-001.md');
    const jsOrig = fs.readFileSync(jsPath, 'utf8');
    fs.writeFileSync(
      jsPath,
      jsOrig
        .replace('key: ecma-262-standard', 'key: ghost-source-key')
        .replace('- FE-TS-001', '- FE-GHOST-999')
        .replace(
          /## 反例[\s\S]*?## 例外与不适用条件/,
          '## 反例\n\n此处故意省略反例代码块。\n\n## 例外与不适用条件'
        ),
      'utf8'
    );
    const brokenRefRes = validateHandbook(brokenRefDir, { checkFileRefs: false });
    expect(brokenRefRes.valid).toBe(false);
    expect(brokenRefRes.errors.some((e) => e.message.includes('Unknown source key'))).toBe(true);
    expect(brokenRefRes.errors.some((e) => e.message.includes('Unknown related rule ID'))).toBe(
      true
    );
    expect(brokenRefRes.errors.some((e) => e.message.includes('## 反例'))).toBe(true);

    // 4. Retired ID reuse
    const retiredDir = createTempHandbookCopy();
    const chaptersPath = path.join(retiredDir, 'handbook/chapters.json');
    const chaptersJson = JSON.parse(fs.readFileSync(chaptersPath, 'utf8')) as {
      retiredIds: string[];
    };
    chaptersJson.retiredIds = ['FE-HTML-001'];
    fs.writeFileSync(chaptersPath, JSON.stringify(chaptersJson, null, 2), 'utf8');
    const retiredRes = validateHandbook(retiredDir, { checkFileRefs: false });
    expect(retiredRes.valid).toBe(false);
    expect(
      retiredRes.errors.some((e) => e.ruleId === 'FE-HTML-001' && e.message.includes('retiredIds'))
    ).toBe(true);
  });

  it('enforces domain-chapter ownership and produces structured diagnostics without TypeError on malformed metadata (R6)', () => {
    // 1. 将 FE-A11Y-001 从第 13 章错配到已存在的第 12 章 -> 必须拒绝
    const wrongChDir = createTempHandbookCopy();
    const a11yPath = path.join(wrongChDir, 'handbook/rules/a11y/FE-A11Y-001.md');
    fs.writeFileSync(
      a11yPath,
      fs.readFileSync(a11yPath, 'utf8').replace(/chapter:\s*['"]13['"]/, "chapter: '12'"),
      'utf8'
    );
    const wrongChRes = validateHandbook(wrongChDir, { checkFileRefs: false });
    expect(wrongChRes.valid).toBe(false);
    expect(
      wrongChRes.errors.some(
        (e) =>
          e.ruleId === 'FE-A11Y-001' &&
          e.field === '/chapter' &&
          e.message.includes('not allowed for domain "A11Y"')
      )
    ).toBe(true);

    // 显式在 chapters.json 登记 allowedChapters: ['12'] 后应允许受控跨章
    const chaptersPath = path.join(wrongChDir, 'handbook/chapters.json');
    const chaptersJson = JSON.parse(fs.readFileSync(chaptersPath, 'utf8')) as {
      domains: Array<{ code: string; allowedChapters?: string[] }>;
    };
    const a11yDomain = chaptersJson.domains.find((d) => d.code === 'A11Y');
    if (a11yDomain) a11yDomain.allowedChapters = ['12'];
    fs.writeFileSync(chaptersPath, JSON.stringify(chaptersJson, null, 2), 'utf8');
    const allowedCrossRes = validateHandbook(wrongChDir, { checkFileRefs: false });
    expect(allowedCrossRes.valid).toBe(true);

    // 2. 删除 FE-CSS-001 的 exceptions.conditions -> 必须返回结构化诊断，严禁抛出 TypeError
    const noCondDir = createTempHandbookCopy();
    const cssPath = path.join(noCondDir, 'handbook/rules/css/FE-CSS-001.md');
    const cssOrig = fs.readFileSync(cssPath, 'utf8');
    const cssNoCond = cssOrig.replace(/ {2}conditions:\n(?: {4}- .*\n)+/, '');
    fs.writeFileSync(cssPath, cssNoCond, 'utf8');
    const noCondRes = validateHandbook(noCondDir, { checkFileRefs: false });
    expect(noCondRes.valid).toBe(false);
    expect(
      noCondRes.errors.some(
        (e) =>
          e.file === 'handbook/rules/css/FE-CSS-001.md' &&
          e.ruleId === 'FE-CSS-001' &&
          e.message.includes('conditions')
      )
    ).toBe(true);

    // 3. 非法 frameworks / metaFrameworks / checkers / fixtures / tests / sources 结构 -> 均返回结构化诊断，无 TypeError
    const malformedDir = createTempHandbookCopy();
    const tsPath = path.join(malformedDir, 'handbook/rules/ts/FE-TS-001.md');
    const tsOrig = fs.readFileSync(tsPath, 'utf8');
    const tsMalformed = tsOrig
      .replace('frameworks: []', 'frameworks:\n    - 123')
      .replace('metaFrameworks: []', 'metaFrameworks:\n    - {}')
      .replace(/ {2}fixtures:\n(?: {4}- .*\n)+/, '  fixtures: "not-an-array"\n')
      .replace(/ {2}tests:\n(?: {4}- .*\n)+/, '  tests: 42\n');
    fs.writeFileSync(tsPath, tsMalformed, 'utf8');

    const sourcesPath = path.join(malformedDir, 'handbook/sources.json');
    const sourcesJson = JSON.parse(fs.readFileSync(sourcesPath, 'utf8')) as {
      sources: Array<Record<string, unknown>>;
    };
    sourcesJson.sources.push({ key: 'bad-src', type: 'LX', url: 'https://invalid-for-lx.example' });
    fs.writeFileSync(sourcesPath, JSON.stringify(sourcesJson, null, 2), 'utf8');

    const malformedRes = validateHandbook(malformedDir, { checkFileRefs: false });
    expect(malformedRes.valid).toBe(false);
    expect(
      malformedRes.errors.some(
        (e) => e.ruleId === 'FE-TS-001' && e.message.includes('/verification/fixtures')
      )
    ).toBe(true);
    expect(
      malformedRes.errors.some(
        (e) => e.ruleId === 'FE-TS-001' && e.message.includes('/scope/frameworks')
      )
    ).toBe(true);
    expect(malformedRes.errors.some((e) => e.file === 'handbook/sources.json')).toBe(true);
  });

  it('detects EN rule parity drift in verifyRepository (R8)', async () => {
    const enDriftRepo = await createTempRepoCopy();
    const enPath = path.join(enDriftRepo, 'generated/rule-reference.en.md');
    fs.writeFileSync(
      enPath,
      fs
        .readFileSync(enPath, 'utf8')
        .replace('| `FE-HTML-001` | Mandatory |', '| `FE-HTML-001` | Reference |'),
      'utf8'
    );
    const enRes = verifyRepository(enDriftRepo);
    expect(enRes.passed).toBe(false);
    expect(enRes.errors.some((e) => e.includes('[EN Rule Ref]') && e.includes('FE-HTML-001'))).toBe(
      true
    );
  });

  it('detects tampered README.md and README_EN.md chapter statistics in verifyRepository (R8)', async () => {
    const statsRepo = await createTempRepoCopy();
    const zhReadme = path.join(statsRepo, 'README.md');
    const zhOrig = fs.readFileSync(zhReadme, 'utf8');
    const zhTampered = zhOrig.includes('其余 **12** 个计划章节')
      ? zhOrig.replace('其余 **12** 个计划章节', '其余 **99** 个计划章节')
      : zhOrig.replace(/\*\*20\*\*\s*个章节/, '**99** 个章节');
    expect(zhTampered).not.toBe(zhOrig);
    fs.writeFileSync(zhReadme, zhTampered, 'utf8');
    const enReadme = path.join(statsRepo, 'README_EN.md');
    const enOrig = fs.readFileSync(enReadme, 'utf8');
    const enTampered = enOrig.includes('remaining **12** planned chapters')
      ? enOrig.replace('remaining **12** planned chapters', 'remaining **11** planned chapters')
      : enOrig.replace(
          /\*\*20\*\*\s*of\s*\*\*20\*\*\s*chapters|All\s*\*\*20\*\*\s*chapters/,
          'All **99** chapters'
        );
    expect(enTampered).not.toBe(enOrig);
    fs.writeFileSync(enReadme, enTampered, 'utf8');
    const statsRes = verifyRepository(statsRepo);
    expect(statsRes.passed).toBe(false);
    expect(statsRes.errors.some((e) => e.includes('[Stats] README.md'))).toBe(true);
    expect(statsRes.errors.some((e) => e.includes('[Stats] README_EN.md'))).toBe(true);
  });

  it('detects stale Explorer, card and artifact counts even with a correct summary', async () => {
    const dir = await createTempRepoCopy();
    const mutate = (file: string, before: RegExp, after: string) => {
      const target = path.join(dir, file);
      const original = fs.readFileSync(target, 'utf8');
      const changed = original.replace(before, after);
      expect(changed).not.toBe(original);
      fs.writeFileSync(target, changed);
    };
    mutate('README_EN.md', /loads all \d+ rules/, 'loads all 128 rules');
    mutate('README.md', /\d+ 张单条规则卡/, '999 张单条规则卡');
    mutate('README.md', /派生产物（\d+ 份）/, '派生产物（999 份）');
    const { errors } = verifyRepository(dir);
    for (const claim of ['128 rules', '999 张单条规则卡', '999 份']) {
      expect(errors).toContainEqual(expect.stringContaining('[Stats] ' + claim));
    }
  });

  it('keeps published checker and fixture counts in sync with the current handbook', () => {
    const readText = (rel: string) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');
    const handbook = validateHandbook(repoRoot);
    expect(handbook.valid).toBe(true);
    type Checker = { ruleKey: string; targetPaths?: string[] };
    const checkers: Checker[] = handbook.data!.rules.flatMap(
      (rule: { metadata: { verification: { checkers: Checker[] } } }) =>
        rule.metadata.verification.checkers
    );
    const keys = new Set(checkers.map((checker) => checker.ruleKey)).size;
    const targets = checkers.flatMap((checker) => checker.targetPaths ?? []).length;
    const { fixtures } = JSON.parse(readText('fixtures/lint/manifest.json')) as {
      fixtures: { expectation: string }[];
    };
    const positive = fixtures.filter((fixture) => fixture.expectation === 'compliant').length;
    const negative = fixtures.filter((fixture) => fixture.expectation === 'violation').length;
    for (const file of ['README.md', 'docs/tooling-and-coverage.md']) {
      const text = readText(file);
      expect(text, file).toContain(`${checkers.length} 条检查器登记`);
      expect(text, file).toContain(`${keys} 个检查器键`);
      expect(text, file).toContain(
        `${fixtures.length} 份静态夹具（${positive} 份正例、${negative} 份反例）`
      );
    }
    expect(readText('docs/tooling-and-coverage.md')).toContain(`${targets} 个生产目标路径`);
    const english = readText('README_EN.md');
    expect(english).toContain(`${checkers.length} checker entries with ${keys} distinct`);
    expect(english).toContain(
      `${fixtures.length} fixtures (${positive} compliant and ${negative} violations)`
    );
  });

  it('detects stale engines.node and LICENSE mismatch in verifyRepository (R8 / Apache-2.0)', async () => {
    const metaRepo = await createTempRepoCopy();
    const pkgPath = path.join(metaRepo, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
      license: string;
      engines: { node: string };
    };
    pkg.engines.node = '>=24.15.0';
    pkg.license = 'MIT';
    fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
    const metaRes = verifyRepository(metaRepo);
    expect(metaRes.passed).toBe(false);
    expect(metaRes.errors.some((e) => e.includes('[Engines]'))).toBe(true);
    expect(metaRes.errors.some((e) => e.includes('[License]'))).toBe(true);
  });

  it('rejects Unicode code-point and trimmed non-whitespace length violations in source/generator before runtime and accepts valid padded supplementary inputs end-to-end (P1-R3)', () => {
    // 1. 复现基线：" 规则检"（4 原始码点，trim 后 3 码点）-> 源文档校验与生成器均必须在生成前拒绝
    const paddedShortDir = createTempHandbookCopy();
    const apiRulePath = path.join(paddedShortDir, 'handbook/rules/api/FE-API-001.md');
    const apiOrig = fs.readFileSync(apiRulePath, 'utf8');
    fs.writeFileSync(
      apiRulePath,
      apiOrig.replace('titleZh: 使用外部响应数据前验证 HTTP 结果及数据契约', "titleZh: ' 规则检'"),
      'utf8'
    );
    const paddedShortRes = validateHandbook(paddedShortDir, { checkFileRefs: false });
    expect(paddedShortRes.valid).toBe(false);
    expect(
      paddedShortRes.errors.some(
        (e) =>
          e.ruleId === 'FE-API-001' &&
          e.field === '/titleZh' &&
          e.message.includes('trimmed Unicode code points (3)')
      )
    ).toBe(true);
    // 即使直接调用 buildExpectedArtifacts，生成器亦必须拒绝输出运行时无法加载的产物
    expect(() => buildExpectedArtifacts(paddedShortRes.data)).toThrow(/trimmed-min-length/);

    // 2. 补充平面低于码点阈值（"𠮷规则"=3 码点、"😀😀"=2 码点）与 5 个补充字符章节（"𠮷𠮷𠮷𠮷𠮷"=5 码点 / UTF-16 10）-> 源校验拒绝
    for (const badTitle of ['𠮷规则', '😀😀']) {
      const badUniDir = createTempHandbookCopy();
      const badApiPath = path.join(badUniDir, 'handbook/rules/api/FE-API-001.md');
      fs.writeFileSync(
        badApiPath,
        apiOrig.replace(
          'titleZh: 使用外部响应数据前验证 HTTP 结果及数据契约',
          `titleZh: '${badTitle}'`
        ),
        'utf8'
      );
      const badUniRes = validateHandbook(badUniDir, { checkFileRefs: false });
      expect(badUniRes.valid, `Source validation must reject ${badTitle}`).toBe(false);
      expect(
        badUniRes.errors.some((e) => e.ruleId === 'FE-API-001' && e.field === '/titleZh')
      ).toBe(true);
    }

    const badSecDir = createTempHandbookCopy();
    const badSecPath = path.join(badSecDir, 'handbook/rules/api/FE-API-001.md');
    fs.writeFileSync(
      badSecPath,
      apiOrig.replace(
        /## 正文规定[\s\S]*?## 原因与典型错误后果/,
        '## 正文规定\n\n𠮷𠮷𠮷𠮷𠮷\n\n## 原因与典型错误后果'
      ),
      'utf8'
    );
    const badSecRes = validateHandbook(badSecDir, { checkFileRefs: false });
    expect(badSecRes.valid).toBe(false);
    expect(
      badSecRes.errors.some(
        (e) =>
          e.ruleId === 'FE-API-001' &&
          e.field === '/sections/specification' &&
          e.message.includes('raw code points=5')
      )
    ).toBe(true);

    // 3. chapters.json 中带空格的短章节/领域名（" 章"、" 域"）与纯空白业务字段 -> 源校验必须在生成前拒绝
    const badMetaDir = createTempHandbookCopy();
    const chPath = path.join(badMetaDir, 'handbook/chapters.json');
    const chJson = JSON.parse(fs.readFileSync(chPath, 'utf8')) as {
      chapters: Array<{ code: string; titleZh: string }>;
      domains: Array<{ code: string; nameZh: string }>;
    };
    const ch12 = chJson.chapters.find((c) => c.code === '12');
    const domApi = chJson.domains.find((d) => d.code === 'API');
    if (ch12) ch12.titleZh = ' 章';
    if (domApi) domApi.nameZh = ' 域';
    fs.writeFileSync(chPath, JSON.stringify(chJson, null, 2), 'utf8');

    const badApiMetaPath = path.join(badMetaDir, 'handbook/rules/api/FE-API-001.md');
    fs.writeFileSync(
      badApiMetaPath,
      apiOrig
        .replace(
          'titleEn: Validate HTTP outcomes and runtime data contracts before consuming external responses',
          "titleEn: ' abc'"
        )
        .replace(/summaryEn: .*\n/, "summaryEn: '   123456789'\n")
        .replace(/ {2}summary: '对不返回 JSON 响应体的接口.*'\n/, "  summary: '      '\n"),
      'utf8'
    );

    const badMetaRes = validateHandbook(badMetaDir, { checkFileRefs: false });
    expect(badMetaRes.valid).toBe(false);
    expect(
      badMetaRes.errors.some(
        (e) => e.file === 'handbook/chapters.json' && e.field.endsWith('/titleZh')
      )
    ).toBe(true);
    expect(
      badMetaRes.errors.some(
        (e) => e.file === 'handbook/chapters.json' && e.field.endsWith('/nameZh')
      )
    ).toBe(true);
    expect(badMetaRes.errors.some((e) => e.ruleId === 'FE-API-001' && e.field === '/titleEn')).toBe(
      true
    );
    expect(
      badMetaRes.errors.some((e) => e.ruleId === 'FE-API-001' && e.field === '/summaryEn')
    ).toBe(true);
    expect(
      badMetaRes.errors.some(
        (e) =>
          e.ruleId === 'FE-API-001' &&
          e.field === '/exceptions/summary' &&
          e.message.includes('whitespace-only')
      )
    ).toBe(true);

    // 4. 正向双向验证：带首尾空格且满足 4 个非空白码点的补充平面标题 " 𠮷规则检 " -> 源校验通过、生成通过、运行时索引与详情一致接受且不改写原文
    const validPaddedDir = createTempHandbookCopy();
    const validApiPath = path.join(validPaddedDir, 'handbook/rules/api/FE-API-001.md');
    fs.writeFileSync(
      validApiPath,
      apiOrig.replace(
        'titleZh: 使用外部响应数据前验证 HTTP 结果及数据契约',
        "titleZh: ' 𠮷规则检 '"
      ),
      'utf8'
    );
    const validPaddedRes = validateHandbook(validPaddedDir, { checkFileRefs: false });
    expect(validPaddedRes.errors).toEqual([]);
    expect(validPaddedRes.valid).toBe(true);

    const artifacts = buildExpectedArtifacts(validPaddedRes.data);
    const generatedIndex = JSON.parse(artifacts.get('generated/explorer/index.json') ?? '{}');
    const generatedDetail = JSON.parse(
      artifacts.get('generated/explorer/rules/FE-API-001.json') ?? '{}'
    );

    const parsedIdx = parseRuleIndexDocument(generatedIndex);
    const parsedDetail = parseRuleDetailDocument(generatedDetail, 'FE-API-001');
    expect(parsedIdx.rules.find((r) => r.id === 'FE-API-001')?.titleZh).toBe(' 𠮷规则检 ');
    expect(parsedDetail.titleZh).toBe(' 𠮷规则检 ');
  });

  it('rejects whitespace-only verification.checkers[].ruleKey (ASCII, U+3000, mixed) under both checkFileRefs=true and checkFileRefs=false (P1-R4 D1)', () => {
    const jsOrig = fs.readFileSync(path.join(repoRoot, 'handbook/rules/js/FE-JS-001.md'), 'utf8');
    // 复用单个轻量文件引用副本并在每个用例间只改写 FE-JS-001.md，消除重复全仓复制导致的 CI 抖动（R10-D）
    const tmpRepo = createLightweightFileRefRepoCopy();
    const jsPath = path.join(tmpRepo, 'handbook/rules/js/FE-JS-001.md');

    const blankRuleKeyCases = [
      { label: 'two ASCII spaces', yamlLiteral: "'  '", rawCodePoints: 2 },
      { label: 'two U+3000 full-width spaces', yamlLiteral: "'\u3000\u3000'", rawCodePoints: 2 },
      {
        label: 'mixed whitespace (space/tab/U+3000)',
        yamlLiteral: '" \\t\\u3000 "',
        rawCodePoints: 4
      }
    ];

    for (const tc of blankRuleKeyCases) {
      fs.writeFileSync(
        jsPath,
        jsOrig.replace('ruleKey: no-unsafe-finally', `ruleKey: ${tc.yamlLiteral}`),
        'utf8'
      );

      for (const checkFileRefs of [true, false]) {
        const res = validateHandbook(tmpRepo, { checkFileRefs });
        expect(
          res.valid,
          `${tc.label} must fail validateHandbook (checkFileRefs=${String(checkFileRefs)})`
        ).toBe(false);
        expect(
          res.errors.some(
            (e) =>
              e.file === 'handbook/rules/js/FE-JS-001.md' &&
              e.ruleId === 'FE-JS-001' &&
              e.field === '/verification/checkers/0/ruleKey' &&
              e.message.includes('whitespace-only') &&
              e.message.includes(`raw code points: ${tc.rawCodePoints}`)
          ),
          `${tc.label} (checkFileRefs=${String(checkFileRefs)}) expected structured ruleKey whitespace diagnostic, got: ${JSON.stringify(res.errors)}`
        ).toBe(true);
      }
    }
  });

  it('reports real checker index, preserves Schema errors, rejects blank sibling verification fields, and accepts real keys (P1-R4 D1)', () => {
    const jsOrig = fs.readFileSync(path.join(repoRoot, 'handbook/rules/js/FE-JS-001.md'), 'utf8');
    const tmpDir = createTempHandbookCopy();
    const tmpJsPath = path.join(tmpDir, 'handbook/rules/js/FE-JS-001.md');

    // 1. 多 checker 场景使用真实下标（/verification/checkers/1/ruleKey）
    fs.writeFileSync(
      tmpJsPath,
      jsOrig.replace(
        '      targetPaths:\n        - scripts/generate.mjs\n        - eslint.config.mjs\n        - examples/rule-explorer/src/controller.ts\n        - tests/unit/contracts.test.ts',
        [
          '      targetPaths:',
          '        - scripts/generate.mjs',
          '        - eslint.config.mjs',
          '        - examples/rule-explorer/src/controller.ts',
          '        - tests/unit/contracts.test.ts',
          '    - tool: ESLint',
          "      ruleKey: '  '",
          '      configRef: eslint.config.mjs'
        ].join('\n')
      ),
      'utf8'
    );
    const multiRes = validateHandbook(tmpDir, { checkFileRefs: false });
    expect(multiRes.valid).toBe(false);
    expect(
      multiRes.errors.some(
        (e) =>
          e.file === 'handbook/rules/js/FE-JS-001.md' &&
          e.ruleId === 'FE-JS-001' &&
          e.field === '/verification/checkers/1/ruleKey' &&
          e.message.includes('whitespace-only')
      )
    ).toBe(true);

    // 2. ruleKey 缺失与低于 Schema minLength(2) -> 保留原有 Schema 错误
    fs.writeFileSync(tmpJsPath, jsOrig.replace('      ruleKey: no-unsafe-finally\n', ''), 'utf8');
    const missingKeyRes = validateHandbook(tmpDir, { checkFileRefs: false });
    expect(missingKeyRes.valid).toBe(false);
    expect(
      missingKeyRes.errors.some(
        (e) =>
          e.file === 'handbook/rules/js/FE-JS-001.md' &&
          e.ruleId === 'FE-JS-001' &&
          e.field === '/verification/checkers/0' &&
          e.message.includes("required property 'ruleKey'")
      )
    ).toBe(true);

    fs.writeFileSync(tmpJsPath, jsOrig.replace('ruleKey: no-unsafe-finally', 'ruleKey: a'), 'utf8');
    const shortKeyRes = validateHandbook(tmpDir, { checkFileRefs: false });
    expect(shortKeyRes.valid).toBe(false);
    expect(
      shortKeyRes.errors.some(
        (e) =>
          e.file === 'handbook/rules/js/FE-JS-001.md' &&
          e.ruleId === 'FE-JS-001' &&
          e.field === '/verification/checkers/0/ruleKey' &&
          e.message.includes('fewer than 2 characters')
      )
    ).toBe(true);

    // 3. 同类 verification 字段在 checkFileRefs=false 时亦独立拒绝纯空白，不依赖文件存在性检查
    fs.writeFileSync(
      tmpJsPath,
      jsOrig
        .replace('configRef: eslint.config.mjs', "configRef: '  '")
        .replace('- scripts/generate.mjs', "- '  '")
        .replace('- fixtures/lint/compliant/fe-js-001-safe-finally.js', "- '   '")
        .replace('- scripts/verify-fixtures.mjs', "- '   '"),
      'utf8'
    );
    const siblingRes = validateHandbook(tmpDir, { checkFileRefs: false });
    expect(siblingRes.valid).toBe(false);
    for (const expectedField of [
      '/verification/checkers/0/configRef',
      '/verification/checkers/0/targetPaths/0',
      '/verification/fixtures/0',
      '/verification/tests/0'
    ]) {
      expect(
        siblingRes.errors.some(
          (e) =>
            e.file === 'handbook/rules/js/FE-JS-001.md' &&
            e.ruleId === 'FE-JS-001' &&
            e.field === expectedField &&
            e.message.includes('whitespace-only')
        ),
        `Expected independent whitespace-only error on ${expectedField}`
      ).toBe(true);
    }

    // 4. 正例：仓库真实工具规则键（含 @、/、-）原样通过源校验、生成器与运行时解析
    const liveValid = validateHandbook(repoRoot, { checkFileRefs: true });
    expect(liveValid.valid).toBe(true);
    const liveArtifacts = buildExpectedArtifacts(liveValid.data);
    for (const [ruleId, expectedRuleKey] of [
      ['FE-JS-001', 'no-unsafe-finally'],
      ['FE-TS-001', '@typescript-eslint/no-floating-promises'],
      ['FE-CSS-001', 'declaration-block-no-duplicate-properties']
    ] as const) {
      const detailJson = JSON.parse(
        liveArtifacts.get(`generated/explorer/rules/${ruleId}.json`) ?? '{}'
      );
      const parsed = parseRuleDetailDocument(detailJson, ruleId);
      expect(parsed.verification.checkers[0]?.ruleKey).toBe(expectedRuleKey);
    }
  });

  it('rejects in-memory mutated whitespace-only checker.ruleKey and verification fields when calling buildExpectedArtifacts directly (P1-R4 D1)', () => {
    const baseValid = validateHandbook(repoRoot, { checkFileRefs: true });
    expect(baseValid.valid).toBe(true);
    const baseData = baseValid.data;
    if (!baseData) {
      throw new Error('Expected validated handbook data');
    }

    const cloneValidatedData = () => ({
      ...baseData,
      rules: baseData.rules.map((r: Record<string, unknown>) => JSON.parse(JSON.stringify(r)))
    });

    const mutations: Array<{
      label: string;
      mutate: (jsRuleMeta: Record<string, unknown>) => void;
      expectedPath: string;
    }> = [
      {
        label: 'ASCII 2 spaces ruleKey',
        mutate: (meta) => {
          (
            (meta.verification as Record<string, unknown>).checkers as Array<
              Record<string, unknown>
            >
          )[0]!.ruleKey = '  ';
        },
        expectedPath: 'detail(FE-JS-001).verification.checkers[0].ruleKey'
      },
      {
        label: 'U+3000 full-width 2 spaces ruleKey',
        mutate: (meta) => {
          (
            (meta.verification as Record<string, unknown>).checkers as Array<
              Record<string, unknown>
            >
          )[0]!.ruleKey = '\u3000\u3000';
        },
        expectedPath: 'detail(FE-JS-001).verification.checkers[0].ruleKey'
      },
      {
        label: 'second checker index 1 blank ruleKey',
        mutate: (meta) => {
          const checkers = (meta.verification as Record<string, unknown>).checkers as Array<
            Record<string, unknown>
          >;
          checkers.push({
            tool: 'ESLint',
            ruleKey: '  ',
            configRef: 'eslint.config.mjs'
          });
        },
        expectedPath: 'detail(FE-JS-001).verification.checkers[1].ruleKey'
      },
      {
        label: 'blank coverageSummary',
        mutate: (meta) => {
          (meta.verification as Record<string, unknown>).coverageSummary = '        ';
        },
        expectedPath: 'detail(FE-JS-001).verification.coverageSummary'
      },
      {
        label: 'blank configRef',
        mutate: (meta) => {
          (
            (meta.verification as Record<string, unknown>).checkers as Array<
              Record<string, unknown>
            >
          )[0]!.configRef = '  ';
        },
        expectedPath: 'detail(FE-JS-001).verification.checkers[0].configRef'
      },
      {
        label: 'blank targetPaths[0]',
        mutate: (meta) => {
          (
            (meta.verification as Record<string, unknown>).checkers as Array<
              Record<string, unknown>
            >
          )[0]!.targetPaths = ['  '];
        },
        expectedPath: 'detail(FE-JS-001).verification.checkers[0].targetPaths[0]'
      },
      {
        label: 'blank fixtures[0]',
        mutate: (meta) => {
          (meta.verification as Record<string, unknown>).fixtures = ['   '];
        },
        expectedPath: 'detail(FE-JS-001).verification.fixtures[0]'
      },
      {
        label: 'blank tests[0]',
        mutate: (meta) => {
          (meta.verification as Record<string, unknown>).tests = ['   '];
        },
        expectedPath: 'detail(FE-JS-001).verification.tests[0]'
      }
    ];

    for (const tc of mutations) {
      const mutatedData = cloneValidatedData();
      const jsRule = mutatedData.rules.find(
        (r: { metadata: { id: string } }) => r.metadata.id === 'FE-JS-001'
      );
      expect(jsRule).toBeDefined();
      tc.mutate(jsRule.metadata);

      expect(
        () => buildExpectedArtifacts(mutatedData),
        `buildExpectedArtifacts must reject ${tc.label}`
      ).toThrow(
        new RegExp(`${tc.expectedPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*blank-only`)
      );
    }
  });

  it('refuses verify:rules, generate, and check:generated on whitespace-only ruleKey without modifying any derived files on disk (P1-R4 D1)', async () => {
    const collectDerivedSnapshot = (dir: string): Map<string, string> => {
      const snapshot = new Map<string, string>();
      const hashFile = (rel: string) => {
        const content = fs.readFileSync(path.join(dir, rel));
        snapshot.set(rel, crypto.createHash('sha256').update(content).digest('hex'));
      };
      hashFile('现代前端开发手册（凌霄版）.md');
      const walk = (sub: string) => {
        const abs = path.join(dir, sub);
        const entries = fs
          .readdirSync(abs, { withFileTypes: true })
          .sort((a, b) => a.name.localeCompare(b.name));
        for (const entry of entries) {
          const rel = `${sub}/${entry.name}`;
          if (entry.isDirectory()) {
            walk(rel);
          } else if (entry.isFile()) {
            hashFile(rel);
          }
        }
      };
      walk('generated');
      return snapshot;
    };

    for (const blankLiteral of ["'  '", "'\u3000\u3000'"]) {
      const tmpRepo = await createTempRepoCopy();
      fs.symlinkSync(
        path.join(repoRoot, 'node_modules'),
        path.join(tmpRepo, 'node_modules'),
        'junction'
      );

      const beforeSnapshot = collectDerivedSnapshot(tmpRepo);
      expect(beforeSnapshot.size).toBeGreaterThanOrEqual(16);

      const jsPath = path.join(tmpRepo, 'handbook/rules/js/FE-JS-001.md');
      fs.writeFileSync(
        jsPath,
        fs
          .readFileSync(jsPath, 'utf8')
          .replace('ruleKey: no-unsafe-finally', `ruleKey: ${blankLiteral}`),
        'utf8'
      );

      for (const cmdArgs of [
        ['scripts/verify-rules.mjs'],
        ['scripts/generate.mjs'],
        ['scripts/generate.mjs', '--check']
      ]) {
        const proc = spawnSync(process.execPath, cmdArgs, {
          cwd: tmpRepo,
          encoding: 'utf8'
        });
        expect(proc.status, `${cmdArgs.join(' ')} (${blankLiteral}) must fail`).not.toBe(0);
        expect(proc.stderr).toContain('handbook/rules/js/FE-JS-001.md');
        expect(proc.stderr).toContain('FE-JS-001');
        expect(proc.stderr).toContain('/verification/checkers/0/ruleKey');
        expect(proc.stderr).toContain('whitespace-only');
      }

      const afterSnapshot = collectDerivedSnapshot(tmpRepo);
      expect([...afterSnapshot.entries()]).toEqual([...beforeSnapshot.entries()]);
    }
  }, 20_000);

  it('rejects post-validation in-memory tampering of scope.hosts, scope.phases, and scope.languages (blank-only and illegal enum) without writing disk artifacts (Phase A)', async () => {
    const tmpRepo = await createTempRepoCopy();
    const baseValid = validateHandbook(tmpRepo, { checkFileRefs: true });
    expect(baseValid.valid).toBe(true);
    const baseData = baseValid.data;
    if (!baseData) throw new Error('Expected validated handbook data');

    // 先验证正常合法值可通过生成器且通过派生 Schema
    const validArtifacts = buildExpectedArtifacts(baseData);
    expect(validArtifacts.size).toBeGreaterThanOrEqual(16);

    const beforeIndexContent = fs.readFileSync(
      path.join(tmpRepo, 'generated/explorer/index.json'),
      'utf8'
    );
    const beforeManualContent = fs.readFileSync(
      path.join(tmpRepo, '现代前端开发手册（凌霄版）.md'),
      'utf8'
    );

    const cloneData = () => ({
      ...baseData,
      rules: baseData.rules.map((r: Record<string, unknown>) => JSON.parse(JSON.stringify(r)))
    });

    const scopeCases: Array<{
      label: string;
      field: 'hosts' | 'phases' | 'languages';
      badValue: string;
      expectedReason: RegExp;
    }> = [
      {
        label: 'blank scope.hosts[0]',
        field: 'hosts',
        badValue: '  ',
        expectedReason: /blank-only/
      },
      {
        label: 'fullwidth blank scope.hosts[0]',
        field: 'hosts',
        badValue: '\u3000\u3000',
        expectedReason: /blank-only/
      },
      {
        label: 'illegal enum scope.hosts[0]',
        field: 'hosts',
        badValue: 'quantum-runtime',
        expectedReason: /illegal enum value "quantum-runtime"/
      },
      {
        label: 'blank scope.phases[0]',
        field: 'phases',
        badValue: '  ',
        expectedReason: /blank-only/
      },
      {
        label: 'illegal enum scope.phases[0]',
        field: 'phases',
        badValue: 'compile-magic',
        expectedReason: /illegal enum value "compile-magic"/
      },
      {
        label: 'blank scope.languages[0]',
        field: 'languages',
        badValue: '  ',
        expectedReason: /blank-only/
      },
      {
        label: 'illegal enum scope.languages[0]',
        field: 'languages',
        badValue: 'cobol',
        expectedReason: /illegal enum value "cobol"/
      }
    ];

    for (const tc of scopeCases) {
      const mutated = cloneData();
      const targetRule = mutated.rules.find(
        (r: { metadata: { id: string } }) => r.metadata.id === 'FE-JS-001'
      );
      expect(targetRule).toBeDefined();
      (targetRule.metadata.scope as Record<string, string[]>)[tc.field] = [tc.badValue];

      let thrownMessage = '';
      try {
        buildExpectedArtifacts(mutated);
      } catch (error) {
        thrownMessage = error instanceof Error ? error.message : String(error);
      }
      expect(thrownMessage, `${tc.label} must throw`).toContain(
        `detail(FE-JS-001).scope.${tc.field}[0]`
      );
      expect(thrownMessage, `${tc.label} reason`).toMatch(tc.expectedReason);

      // 派生 Schema 自身也必须拒绝非法枚举（防单点失效）
      const rawDetail = JSON.parse(
        fs.readFileSync(path.join(tmpRepo, 'generated/explorer/rules/FE-JS-001.json'), 'utf8')
      ) as { scope: Record<string, string[]> };
      rawDetail.scope[tc.field] = [tc.badValue];
      expect(
        baseData.validators.ruleDetail(rawDetail),
        `rule-detail.schema.json must reject ${tc.label}`
      ).toBe(false);
    }

    // 确认失败未污染磁盘既有派生产物
    expect(fs.readFileSync(path.join(tmpRepo, 'generated/explorer/index.json'), 'utf8')).toBe(
      beforeIndexContent
    );
    expect(fs.readFileSync(path.join(tmpRepo, '现代前端开发手册（凌霄版）.md'), 'utf8')).toBe(
      beforeManualContent
    );
  });
});

describe('R1 & P1-R2 (A/B/C) bidirectional handbook <-> manifest <-> production config & fixture verification regressions', () => {
  // 子进程真跑 verify:fixtures：覆盖全部夹具与生产目标，慢机器上要 25s 以上，超时给 60s。
  it('passes verify:fixtures in fresh subprocess under normal env (without TSESTREE_SINGLE_RUN) (A)', async () => {
    const handbook = validateHandbook(repoRoot);
    expect(handbook.valid).toBe(true);
    const expectedProdTargets = handbook.data!.rules.reduce(
      (
        sum: number,
        r: { metadata: { verification: { checkers: Array<{ targetPaths?: string[] }> } } }
      ) =>
        sum +
        r.metadata.verification.checkers.reduce(
          (s: number, c: { targetPaths?: string[] }) => s + (c.targetPaths?.length ?? 0),
          0
        ),
      0
    );
    const cleanRepo = await createTempRepoCopy();
    const normalProc = runFixtureVerifierSubprocess(cleanRepo, { CI: undefined });
    expect(normalProc.status).toBe(0);
    expect(normalProc.stdout).toContain(
      `Verified ${expectedProdTargets} production target path(s)`
    );
    expect(normalProc.stdout).toContain('[default-stylelint]');
    expect(normalProc.stdout).toContain('probeHits=2');
  }, 60_000);

  it('passes verify:fixtures in fresh subprocess under CI=true (without TSESTREE_SINGLE_RUN) (A)', async () => {
    const handbook = validateHandbook(repoRoot);
    expect(handbook.valid).toBe(true);
    const expectedProdTargets = handbook.data!.rules.reduce(
      (
        sum: number,
        r: { metadata: { verification: { checkers: Array<{ targetPaths?: string[] }> } } }
      ) =>
        sum +
        r.metadata.verification.checkers.reduce(
          (s: number, c: { targetPaths?: string[] }) => s + (c.targetPaths?.length ?? 0),
          0
        ),
      0
    );
    const cleanRepo = await createTempRepoCopy();
    const ciProc = runFixtureVerifierSubprocess(cleanRepo, { CI: 'true' });
    expect(ciProc.status).toBe(0);
    expect(ciProc.stdout).toContain(`Verified ${expectedProdTargets} production target path(s)`);
    expect(ciProc.stdout).toContain('[default-stylelint]');
    expect(ciProc.stdout).toContain('probeHits=2');
  }, 60_000);

  it('fails in isolated subprocess under normal env when production app TS rule is disabled while fixtures stay enabled (A / C)', async () => {
    const tsOffRepo = await createTempRepoCopy();
    const eslintPath = path.join(tsOffRepo, 'eslint.config.mjs');
    const eslintOrig = fs.readFileSync(eslintPath, 'utf8');
    const tsOffContent = eslintOrig.replace(
      /(name: 'lingxiao\/ts-app-typechecked'[\s\S]*?'@typescript-eslint\/no-floating-promises': \[\s*)'error',/,
      "$1'off',"
    );
    expect(tsOffContent).not.toBe(eslintOrig);
    fs.writeFileSync(eslintPath, tsOffContent, 'utf8');

    const tsOffProc = runFixtureVerifierSubprocess(tsOffRepo, { CI: undefined });
    expect(tsOffProc.status).not.toBe(0);
    expect(tsOffProc.stderr).toContain('[ProdConfig] FE-TS-001');
    expect(tsOffProc.stderr).toContain('[scope=app-ts]');
    expect(tsOffProc.stderr).toContain('@typescript-eslint/no-floating-promises');
    expect(tsOffProc.stderr).toContain('severity 2');
  }, 60_000);

  it('fails in isolated subprocess under CI=true when production app TS rule is disabled (A)', async () => {
    const eslintOrig = fs.readFileSync(path.join(repoRoot, 'eslint.config.mjs'), 'utf8');
    const tsOffRepo = await createTempRepoCopy();
    const tsOffContent = eslintOrig.replace(
      /(name: 'lingxiao\/ts-app-typechecked'[\s\S]*?'@typescript-eslint\/no-floating-promises': \[\s*)'error',/,
      "$1'off',"
    );
    fs.writeFileSync(path.join(tsOffRepo, 'eslint.config.mjs'), tsOffContent, 'utf8');
    const tsOffProc = runFixtureVerifierSubprocess(tsOffRepo, { CI: 'true' });
    expect(tsOffProc.status).not.toBe(0);
    expect(tsOffProc.stderr).toContain('[ProdConfig] FE-TS-001');
    expect(tsOffProc.stderr).toContain('[scope=app-ts]');
  }, 60_000);

  it('fails in isolated subprocess under CI=true when TS type info is lost (A)', async () => {
    const eslintOrig = fs.readFileSync(path.join(repoRoot, 'eslint.config.mjs'), 'utf8');
    const noTypeRepo = await createTempRepoCopy();
    const noTypeContent = eslintOrig.replace(
      /(name: 'lingxiao\/ts-app-typechecked'[\s\S]*?)project: \['\.\/tsconfig\.app\.json'\],/,
      '$1'
    );
    expect(noTypeContent).not.toBe(eslintOrig);
    fs.writeFileSync(path.join(noTypeRepo, 'eslint.config.mjs'), noTypeContent, 'utf8');
    const noTypeProc = runFixtureVerifierSubprocess(noTypeRepo, { CI: 'true' });
    expect(noTypeProc.status).not.toBe(0);
    expect(noTypeProc.stderr).toContain('[ProdConfig] FE-TS-001');
    expect(noTypeProc.stderr).toContain('[scope=app-ts]');
    expect(noTypeProc.stderr).toContain('missing TypeScript project/projectService');
  }, 60_000);

  it('fails in isolated subprocess under CI=true when ignoreVoid is flipped to true (A)', async () => {
    const eslintOrig = fs.readFileSync(path.join(repoRoot, 'eslint.config.mjs'), 'utf8');
    const ignoreVoidRepo = await createTempRepoCopy();
    fs.writeFileSync(
      path.join(ignoreVoidRepo, 'eslint.config.mjs'),
      eslintOrig.replace(/ignoreVoid: false/g, 'ignoreVoid: true'),
      'utf8'
    );
    const ignoreVoidProc = runFixtureVerifierSubprocess(ignoreVoidRepo, { CI: 'true' });
    expect(ignoreVoidProc.status).not.toBe(0);
    expect(ignoreVoidProc.stderr).toContain('[ProdConfig] FE-TS-001');
    expect(ignoreVoidProc.stderr).toContain('ignoreVoid');
  }, 60_000);

  it('fails verify:fixtures when default stylelint.config.mjs ignores fixtures/lint/compliant/** (B)', async () => {
    const cssIgnoreRepo = await createTempRepoCopy();
    const stylelintPath = path.join(cssIgnoreRepo, 'stylelint.config.mjs');
    const stylelintOrig = fs.readFileSync(stylelintPath, 'utf8');
    const mutated = stylelintOrig.replace(
      "'fixtures/lint/violations/**'",
      "'fixtures/lint/violations/**', 'fixtures/lint/compliant/**'"
    );
    expect(mutated).not.toBe(stylelintOrig);
    fs.writeFileSync(stylelintPath, mutated, 'utf8');

    const failProc = runFixtureVerifierSubprocess(cssIgnoreRepo, { CI: undefined });
    expect(failProc.status).not.toBe(0);
    expect(failProc.stderr).toContain('fixtures/lint/compliant/fe-css-001-clean-and-fallback.css');
    expect(failProc.stderr).toContain('ignored by default stylelint.config.mjs');
  }, 60_000);

  it('fails verify:fixtures when FE-TS-001 drops app-ts targets while disabling app TS rule (C)', async () => {
    const tsRuleOrig = fs.readFileSync(
      path.join(repoRoot, 'handbook/rules/ts/FE-TS-001.md'),
      'utf8'
    );
    const eslintOrig = fs.readFileSync(path.join(repoRoot, 'eslint.config.mjs'), 'utf8');
    const dropAppRepo = await createTempRepoCopy();
    const eslintMut = eslintOrig.replace(
      /(name: 'lingxiao\/ts-app-typechecked'[\s\S]*?'@typescript-eslint\/no-floating-promises': \[\s*)'error',/,
      "$1'off',"
    );
    fs.writeFileSync(path.join(dropAppRepo, 'eslint.config.mjs'), eslintMut, 'utf8');
    const tsRuleNoApp = tsRuleOrig.replace(
      '      targetPaths:\n        - examples/rule-explorer/src/main.ts\n        - examples/rule-explorer/src/controller.ts\n        - tests/unit/async-controller.test.ts',
      '      targetPaths:\n        - tests/unit/async-controller.test.ts'
    );
    expect(tsRuleNoApp).not.toBe(tsRuleOrig);
    fs.writeFileSync(path.join(dropAppRepo, 'handbook/rules/ts/FE-TS-001.md'), tsRuleNoApp, 'utf8');

    const dropAppProc = runFixtureVerifierSubprocess(dropAppRepo, { CI: undefined });
    expect(dropAppProc.status).not.toBe(0);
    expect(dropAppProc.stderr).toContain('[ProdScope] FE-TS-001');
    expect(dropAppProc.stderr).toContain('scope "app-ts"');
  }, 60_000);

  it('fails verify:fixtures when FE-TS-001 drops unit-test-ts targets (C)', async () => {
    const tsRuleOrig = fs.readFileSync(
      path.join(repoRoot, 'handbook/rules/ts/FE-TS-001.md'),
      'utf8'
    );
    const dropTestRepo = await createTempRepoCopy();
    const tsRuleNoTest = tsRuleOrig.replace(
      '      targetPaths:\n        - examples/rule-explorer/src/main.ts\n        - examples/rule-explorer/src/controller.ts\n        - tests/unit/async-controller.test.ts',
      '      targetPaths:\n        - examples/rule-explorer/src/main.ts\n        - examples/rule-explorer/src/controller.ts'
    );
    fs.writeFileSync(
      path.join(dropTestRepo, 'handbook/rules/ts/FE-TS-001.md'),
      tsRuleNoTest,
      'utf8'
    );
    const dropTestProc = runFixtureVerifierSubprocess(dropTestRepo, { CI: undefined });
    expect(dropTestProc.status).not.toBe(0);
    expect(dropTestProc.stderr).toContain('[ProdScope] FE-TS-001');
    expect(dropTestProc.stderr).toContain('scope "unit-test-ts"');
  }, 60_000);

  it('fails verify:fixtures when FE-TS-001 drops required targetScopes (C)', async () => {
    const tsRuleOrig = fs.readFileSync(
      path.join(repoRoot, 'handbook/rules/ts/FE-TS-001.md'),
      'utf8'
    );
    const tsRuleNoApp = tsRuleOrig.replace(
      '      targetPaths:\n        - examples/rule-explorer/src/main.ts\n        - examples/rule-explorer/src/controller.ts\n        - tests/unit/async-controller.test.ts',
      '      targetPaths:\n        - tests/unit/async-controller.test.ts'
    );
    const dropScopeTooRepo = await createTempRepoCopy();
    const tsRuleNoAppScope = tsRuleNoApp.replace(
      '      targetScopes:\n        - app-ts\n        - unit-test-ts',
      '      targetScopes:\n        - unit-test-ts'
    );
    fs.writeFileSync(
      path.join(dropScopeTooRepo, 'handbook/rules/ts/FE-TS-001.md'),
      tsRuleNoAppScope,
      'utf8'
    );
    const dropScopeProc = runFixtureVerifierSubprocess(dropScopeTooRepo, { CI: undefined });
    expect(dropScopeProc.status).not.toBe(0);
    expect(dropScopeProc.stderr).toContain('[ProdScope] FE-TS-001');
    expect(dropScopeProc.stderr).toContain('must declare required scope "app-ts"');
  }, 60_000);

  it('fails in isolated subprocess when production JS/MJS rule is disabled', async () => {
    const eslintOrig = fs.readFileSync(path.join(repoRoot, 'eslint.config.mjs'), 'utf8');
    const jsOffRepo = await createTempRepoCopy();
    const jsOffContent = eslintOrig.replace(
      /name: 'lingxiao\/js-node-scripts-and-configs'[\s\S]*?'no-unsafe-finally': 'error'/,
      (segment) => segment.replace("'no-unsafe-finally': 'error'", "'no-unsafe-finally': 'off'")
    );
    fs.writeFileSync(path.join(jsOffRepo, 'eslint.config.mjs'), jsOffContent, 'utf8');
    const jsOffProc = runFixtureVerifierSubprocess(jsOffRepo, { CI: undefined });
    expect(jsOffProc.status).not.toBe(0);
    expect(jsOffProc.stderr).toContain('[ProdConfig] FE-JS-001');
    expect(jsOffProc.stderr).toContain('[scope=node-js-scripts]');
    expect(jsOffProc.stderr).toContain('no-unsafe-finally');
    expect(jsOffProc.stderr).toContain('severity 2');
  }, 60_000);

  it('fails in isolated subprocess when production CSS rule is downgraded to warning', async () => {
    const cssWarnRepo = await createTempRepoCopy();
    const stylelintPath = path.join(cssWarnRepo, 'stylelint.config.mjs');
    const stylelintOrig = fs.readFileSync(stylelintPath, 'utf8');
    fs.writeFileSync(
      stylelintPath,
      stylelintOrig.replace(
        "ignore: ['consecutive-duplicates-with-different-values']",
        "ignore: ['consecutive-duplicates-with-different-values'], severity: 'warning'"
      ),
      'utf8'
    );
    const cssWarnProc = runFixtureVerifierSubprocess(cssWarnRepo);
    expect(cssWarnProc.status).not.toBe(0);
    expect(cssWarnProc.stderr).toContain('severity "error"');
  }, 60_000);

  it('fails in isolated subprocess when critical option ignoreVoid is flipped to true', async () => {
    const eslintOrig = fs.readFileSync(path.join(repoRoot, 'eslint.config.mjs'), 'utf8');
    const ignoreVoidRepo = await createTempRepoCopy();
    fs.writeFileSync(
      path.join(ignoreVoidRepo, 'eslint.config.mjs'),
      eslintOrig.replace(/ignoreVoid: false/g, 'ignoreVoid: true'),
      'utf8'
    );
    const ignoreVoidProc = runFixtureVerifierSubprocess(ignoreVoidRepo);
    expect(ignoreVoidProc.status).not.toBe(0);
    expect(ignoreVoidProc.stderr).toContain('ignoreVoid');
  }, 60_000);

  it('fails when all fixtures of a rule or a single compliant fixture are deleted from manifest.json', async () => {
    const baseManifest = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'fixtures/lint/manifest.json'), 'utf8')
    ) as {
      fixtures: Array<{ id: string; ruleId: string }>;
    };

    const tmpRepo = createLightweightFileRefRepoCopy();
    const manifestPath = path.join(tmpRepo, 'fixtures/lint/manifest.json');

    // 1. 删除 FE-TS-001 全部夹具清单记录
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        { fixtures: baseManifest.fixtures.filter((f) => f.ruleId !== 'FE-TS-001') },
        null,
        2
      ),
      'utf8'
    );
    const dropTsRes = await verifyLintFixtures({
      repoRoot: tmpRepo,
      skipProductionChecks: true
    });
    expect(dropTsRes.passed).toBe(false);
    expect(
      dropTsRes.failures.some(
        (f) => f.includes('FE-TS-001') && f.includes('missing from fixtures/lint/manifest.json')
      )
    ).toBe(true);

    // 2. 仅删除一个必要合规夹具记录
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        { fixtures: baseManifest.fixtures.filter((f) => f.id !== 'fe-js-001-compliant') },
        null,
        2
      ),
      'utf8'
    );
    const dropOneRes = await verifyLintFixtures({
      repoRoot: tmpRepo,
      skipProductionChecks: true
    });
    expect(dropOneRes.passed).toBe(false);
    expect(dropOneRes.failures.some((f) => f.includes('missing a compliant fixture'))).toBe(true);
  }, 60_000);

  it('fails when manifest ruleIds are misbound, checker.ruleKey is nonexistent, or checker.configRef mismatches tool', async () => {
    const baseManifestRaw = fs.readFileSync(
      path.join(repoRoot, 'fixtures/lint/manifest.json'),
      'utf8'
    );
    const baseManifest = JSON.parse(baseManifestRaw) as {
      fixtures: Array<{ id: string; ruleId: string }>;
    };
    const tmpRepo = createLightweightFileRefRepoCopy();
    const manifestPath = path.join(tmpRepo, 'fixtures/lint/manifest.json');
    const jsRulePath = path.join(tmpRepo, 'handbook/rules/js/FE-JS-001.md');
    const jsRuleOrig = fs.readFileSync(jsRulePath, 'utf8');

    // 1. 将全部夹具 ruleId 指向 FE-JS-001
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        { fixtures: baseManifest.fixtures.map((f) => ({ ...f, ruleId: 'FE-JS-001' })) },
        null,
        2
      ),
      'utf8'
    );
    const misbindRes = await verifyLintFixtures({
      repoRoot: tmpRepo,
      skipProductionChecks: true
    });
    expect(misbindRes.passed).toBe(false);
    expect(
      misbindRes.failures.some((f) =>
        f.includes('does not match any checker declared in FE-JS-001')
      )
    ).toBe(true);
    fs.writeFileSync(manifestPath, baseManifestRaw, 'utf8');

    // 2. 修改 FE-JS-001 的 checker.ruleKey 为不存在的规则键
    fs.writeFileSync(
      jsRulePath,
      jsRuleOrig.replace('ruleKey: no-unsafe-finally', 'ruleKey: no-such-eslint-rule'),
      'utf8'
    );
    const ghostRuleRes = await verifyLintFixtures({
      repoRoot: tmpRepo,
      skipProductionChecks: true
    });
    expect(ghostRuleRes.passed).toBe(false);
    expect(ghostRuleRes.failures.some((f) => f.includes('no-such-eslint-rule'))).toBe(true);

    // 3. 将 checker.configRef 指向不对应的配置（ESLint 指向 stylelint.config.mjs）
    fs.writeFileSync(
      jsRulePath,
      jsRuleOrig.replace('configRef: eslint.config.mjs', 'configRef: stylelint.config.mjs'),
      'utf8'
    );
    const wrongCfgRes = await verifyLintFixtures({
      repoRoot: tmpRepo,
      skipProductionChecks: true
    });
    expect(wrongCfgRes.passed).toBe(false);
    expect(wrongCfgRes.failures.some((f) => f.includes('must reference "eslint.config.mjs"'))).toBe(
      true
    );
  }, 60_000);

  it('fails on ESLint warning downgrade, contradictory expectedCount, missing TS type info, and ignored fixture paths', async () => {
    // 1. ESLint 规则降级为 warn
    const warnEslint = [
      ...createEslintConfig({ includeViolations: true }),
      { files: ['fixtures/lint/**/*.js'], rules: { 'no-unsafe-finally': 'warn' } }
    ];
    const warnRes = await verifyLintFixtures({
      repoRoot,
      skipHandbookCheck: true,
      skipProductionChecks: true,
      manifest: [
        {
          id: 'neg-warn-rule',
          ruleId: 'FE-JS-001',
          tool: 'eslint',
          file: 'fixtures/lint/violations/fe-js-001-unsafe-finally.js',
          expectation: 'violation',
          expectedRule: 'no-unsafe-finally',
          expectedCount: 2,
          requireTypeInfo: false
        }
      ],
      eslintConfig: warnEslint
    });
    expect(warnRes.passed).toBe(false);
    expect(warnRes.failures.some((f) => f.includes('configured as error'))).toBe(true);

    // 2. 矛盾预期次数：合规样例声明 1、违规样例声明 0
    const badCountRes = await verifyLintFixtures({
      repoRoot,
      skipHandbookCheck: true,
      skipProductionChecks: true,
      manifest: [
        {
          id: 'neg-bad-compliant-count',
          ruleId: 'FE-JS-001',
          tool: 'eslint',
          file: 'fixtures/lint/compliant/fe-js-001-safe-finally.js',
          expectation: 'compliant',
          expectedRule: 'no-unsafe-finally',
          expectedCount: 1,
          requireTypeInfo: false
        },
        {
          id: 'neg-bad-violation-count',
          ruleId: 'FE-JS-001',
          tool: 'eslint',
          file: 'fixtures/lint/violations/fe-js-001-unsafe-finally.js',
          expectation: 'violation',
          expectedRule: 'no-unsafe-finally',
          expectedCount: 0,
          requireTypeInfo: false
        }
      ]
    });
    expect(badCountRes.passed).toBe(false);
    expect(
      badCountRes.failures.some((f) =>
        f.includes('compliant fixture must have expectedCount === 0')
      )
    ).toBe(true);
    expect(
      badCountRes.failures.some((f) => f.includes('violation fixture must have expectedCount >= 1'))
    ).toBe(true);

    // 3. TS 类型信息移除
    const noTypeInfoConfig = createEslintConfig({ includeViolations: true }).map((cfg) => {
      if ('name' in cfg && cfg.name === 'lingxiao/ts-lint-fixtures-typechecked') {
        const langOpts = 'languageOptions' in cfg && cfg.languageOptions ? cfg.languageOptions : {};
        return { ...cfg, languageOptions: { ...langOpts, parserOptions: {} } };
      }
      return cfg;
    });
    const noTypeRes = await verifyLintFixtures({
      repoRoot,
      skipHandbookCheck: true,
      skipProductionChecks: true,
      manifest: [
        {
          id: 'neg-missing-ts-type-info',
          ruleId: 'FE-TS-001',
          tool: 'eslint',
          file: 'fixtures/lint/violations/fe-ts-001-floating-promises.ts',
          expectation: 'violation',
          expectedRule: '@typescript-eslint/no-floating-promises',
          expectedCount: 2,
          requireTypeInfo: true
        }
      ],
      eslintConfig: noTypeInfoConfig
    });
    expect(noTypeRes.passed).toBe(false);
    expect(
      noTypeRes.failures.some((f) => f.includes('missing TypeScript project/projectService'))
    ).toBe(true);

    // 4. 文件被忽略
    const ignoredRes = await verifyLintFixtures({
      repoRoot,
      skipHandbookCheck: true,
      skipProductionChecks: true,
      manifest: [
        {
          id: 'neg-ignored-file',
          ruleId: 'FE-JS-001',
          tool: 'eslint',
          file: 'fixtures/lint/violations/fe-js-001-unsafe-finally.js',
          expectation: 'violation',
          expectedRule: 'no-unsafe-finally',
          expectedCount: 2,
          requireTypeInfo: false
        }
      ],
      eslintConfig: createEslintConfig({ includeViolations: false })
    });
    expect(ignoredRes.passed).toBe(false);
    expect(ignoredRes.failures.some((f) => f.includes('File is ignored'))).toBe(true);
  }, 60_000);

  it('fails when default ESLint config ignores production application paths', async () => {
    const ignoredProdConfig = [
      { ignores: ['examples/rule-explorer/src/**'] },
      ...createEslintConfig({ includeViolations: false })
    ];
    const ignoredProdRes = await verifyLintFixtures({
      repoRoot,
      eslintProdConfig: ignoredProdConfig,
      eslintConfig: createEslintConfig({ includeViolations: true }),
      stylelintProdConfig: createStylelintConfig({ includeViolations: false }),
      stylelintConfig: createStylelintConfig({ includeViolations: true })
    });
    expect(ignoredProdRes.passed).toBe(false);
    expect(ignoredProdRes.failures.some((f) => f.includes('production path is ignored'))).toBe(
      true
    );
  }, 15_000);

  it('fails on broken syntax, unexpected extra diagnostics, and disabled Stylelint rules', async () => {
    // 1. 语法损坏
    const brokenJsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-syntax-test-'));
    tempDirs.push(brokenJsDir);
    fs.writeFileSync(
      path.join(brokenJsDir, 'broken.js'),
      'export function broken( { return 1;\n',
      'utf8'
    );
    const syntaxRes = await verifyLintFixtures({
      repoRoot: brokenJsDir,
      skipHandbookCheck: true,
      skipProductionChecks: true,
      manifest: [
        {
          id: 'neg-broken-syntax',
          ruleId: 'FE-JS-001',
          tool: 'eslint',
          file: 'broken.js',
          expectation: 'violation',
          expectedRule: 'no-unsafe-finally',
          expectedCount: 1,
          requireTypeInfo: false
        }
      ],
      eslintConfig: [{ files: ['**/*.js'], rules: { 'no-unsafe-finally': 'error' } }]
    });
    expect(syntaxRes.passed).toBe(false);
    expect(syntaxRes.failures.some((f) => f.includes('syntax/parse/config error'))).toBe(true);

    // 2. 意外额外诊断
    const extraDiagDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-extra-diag-'));
    tempDirs.push(extraDiagDir);
    fs.writeFileSync(
      path.join(extraDiagDir, 'extra.js'),
      'export function demo() {\n  const unusedExtraVar = 1;\n  try {\n    return 1;\n  } finally {\n    return 2;\n  }\n}\n',
      'utf8'
    );
    const extraDiagRes = await verifyLintFixtures({
      repoRoot: extraDiagDir,
      skipHandbookCheck: true,
      skipProductionChecks: true,
      manifest: [
        {
          id: 'neg-extra-diagnostic',
          ruleId: 'FE-JS-001',
          tool: 'eslint',
          file: 'extra.js',
          expectation: 'violation',
          expectedRule: 'no-unsafe-finally',
          expectedCount: 1,
          requireTypeInfo: false
        }
      ],
      eslintConfig: [
        { files: ['**/*.js'], rules: { 'no-unsafe-finally': 'error', 'no-unused-vars': 'error' } }
      ]
    });
    expect(extraDiagRes.passed).toBe(false);
    expect(
      extraDiagRes.failures.some((f) => f.includes('Unexpected extra ESLint diagnostic'))
    ).toBe(true);

    // 3. Stylelint 规则被关闭
    const baseStylelint = createStylelintConfig({ includeViolations: true });
    const cssOffRes = await verifyLintFixtures({
      repoRoot,
      skipHandbookCheck: true,
      skipProductionChecks: true,
      manifest: [
        {
          id: 'neg-stylelint-disabled',
          ruleId: 'FE-CSS-001',
          tool: 'stylelint',
          file: 'fixtures/lint/violations/fe-css-001-duplicate-same-value.css',
          expectation: 'violation',
          expectedRule: 'declaration-block-no-duplicate-properties',
          expectedCount: 1
        }
      ],
      stylelintConfig: {
        ...baseStylelint,
        rules: { ...baseStylelint.rules, 'declaration-block-no-duplicate-properties': null }
      }
    });
    expect(cssOffRes.passed).toBe(false);
    expect(cssOffRes.failures.some((f) => f.includes('to be enabled'))).toBe(true);
  }, 60_000);
});

describe('R1 & R10-C formal deliverable visibility, AI template guards, 6-lockfile parity, and no-git fallback', () => {
  it('passes verifyRepository and checkReleaseReadiness on a clean copy built strictly from Git-visible files (R1)', async () => {
    const gitFixture = await createTempRepoCopy();
    expect(spawnSync('git', ['init', '-q'], { cwd: gitFixture }).status).toBe(0);
    const gitOut = spawnSync(
      'git',
      ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      {
        cwd: gitFixture,
        encoding: 'utf8'
      }
    );
    expect(gitOut.status).toBe(0);
    const visibleFiles = gitOut.stdout.split('\0').filter((f) => f.length > 0);
    expect(
      visibleFiles.some((file) => file.startsWith('editors/') || file === 'site/editors.md')
    ).toBe(false);
    expect(visibleFiles).toContain('ai/.cursor/rules/lingxiao-frontend.mdc');
    expect(visibleFiles).toContain('ai/.cursor/rules/lingxiao-frontend.en.mdc');

    const cleanDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-git-visible-'));
    tempDirs.push(cleanDir);
    // ls-files lists individual files. Avoid a recursive copy and directory lookup per file.
    for (const parent of new Set(visibleFiles.map((rel) => path.dirname(rel)))) {
      fs.mkdirSync(path.join(cleanDir, parent), { recursive: true });
    }
    for (const rel of visibleFiles) {
      fs.copyFileSync(path.join(gitFixture, rel), path.join(cleanDir, rel));
    }

    const repoRes = verifyRepository(cleanDir);
    expect(repoRes.errors).toEqual([]);
    expect(repoRes.passed).toBe(true);
    expect(repoRes.usedGit).toBe(false);

    const releaseRes = checkReleaseReadiness(cleanDir);
    expect(releaseRes.errors).toEqual([]);
    expect(releaseRes.passed).toBe(true);
    expect(releaseRes.usedGit).toBe(false);
  });

  it('rejects a retired page, missing offline workflow and missing downstream rule in both delivery checks', async () => {
    const copy = await createTempRepoCopy();
    const oldPage = path.join(copy, 'site/editors.md');
    fs.writeFileSync(oldPage, '# Obsolete page\n');
    const workflow = 'skills/modern-frontend-guidelines/workflows.md';
    fs.unlinkSync(path.join(copy, workflow));
    const downstreamRule = 'downstream/eslint-rules/no-index-key.mjs';
    fs.unlinkSync(path.join(copy, downstreamRule));
    const repo = verifyRepository(copy);
    const release = checkReleaseReadiness(copy);
    for (const result of [repo, release]) {
      expect(result.errors).toContain('[Deliverable] Retired file present: site/editors.md');
      expect(result.errors).toContain(`[Deliverable] Missing required file: ${workflow}`);
      expect(result.errors).toContain(`[Deliverable] Missing required file: ${downstreamRule}`);
    }
    expect(release.errors).toContain(
      '[Skill] [BrokenLink] SKILL.md links to missing internal target: "./workflows.md"'
    );
  });

  it('rejects missing or blank Cursor instructions and unknown AI rule IDs in both gates (R1)', async () => {
    const tmpRepo = await createTempRepoCopy();

    // 1. 缺失中文 Cursor 模板
    const zhCursor = path.join(tmpRepo, 'ai/.cursor/rules/lingxiao-frontend.mdc');
    const zhCursorOrig = fs.readFileSync(zhCursor, 'utf8');
    fs.unlinkSync(zhCursor);
    expect(verifyRepository(tmpRepo).errors.some((e) => e.includes('lingxiao-frontend.mdc'))).toBe(
      true
    );
    expect(
      checkReleaseReadiness(tmpRepo).errors.some((e) => e.includes('lingxiao-frontend.mdc'))
    ).toBe(true);
    fs.writeFileSync(zhCursor, zhCursorOrig, 'utf8');

    // 2. 缺失英文 Cursor 模板
    const enCursor = path.join(tmpRepo, 'ai/.cursor/rules/lingxiao-frontend.en.mdc');
    const enCursorOrig = fs.readFileSync(enCursor, 'utf8');
    fs.unlinkSync(enCursor);
    expect(
      verifyRepository(tmpRepo).errors.some((e) => e.includes('lingxiao-frontend.en.mdc'))
    ).toBe(true);
    expect(
      checkReleaseReadiness(tmpRepo).errors.some((e) => e.includes('lingxiao-frontend.en.mdc'))
    ).toBe(true);

    // 3. 英文 Cursor 模板纯空白
    fs.writeFileSync(enCursor, '   \n\n', 'utf8');
    expect(
      verifyRepository(tmpRepo).errors.some(
        (e) => e.includes('[Template]') && e.includes('lingxiao-frontend.en.mdc')
      )
    ).toBe(true);
    expect(
      checkReleaseReadiness(tmpRepo).errors.some(
        (e) => e.includes('[Template]') && e.includes('lingxiao-frontend.en.mdc')
      )
    ).toBe(true);
    fs.writeFileSync(enCursor, enCursorOrig, 'utf8');

    // 4. 在 ai/CLAUDE.md 注入不存在的正式规则编号 FE-JS-999
    const claudePath = path.join(tmpRepo, 'ai/CLAUDE.md');
    const claudeOrig = fs.readFileSync(claudePath, 'utf8');
    fs.writeFileSync(claudePath, `${claudeOrig}\n- 非法规则引用：FE-JS-999。\n`, 'utf8');
    expect(
      verifyRepository(tmpRepo).errors.some(
        (e) => e.includes('[TemplateRuleRef]') && e.includes('FE-JS-999')
      )
    ).toBe(true);
    expect(
      checkReleaseReadiness(tmpRepo).errors.some(
        (e) => e.includes('[TemplateRuleRef]') && e.includes('FE-JS-999')
      )
    ).toBe(true);
    fs.writeFileSync(claudePath, claudeOrig, 'utf8');
  }, 15_000);

  it('rejects missing and tampered subproject lockfiles in both gates (R1)', async () => {
    const tmpRepo = await createTempRepoCopy();
    // 子项目锁文件缺失（examples/angular/package-lock.json）
    const ngLockPath = path.join(tmpRepo, 'examples/angular/package-lock.json');
    const ngLockOrig = fs.readFileSync(ngLockPath, 'utf8');
    fs.unlinkSync(ngLockPath);
    expect(
      verifyRepository(tmpRepo).errors.some(
        (e) => e.includes('[Lockfile]') && e.includes('examples/angular/package-lock.json')
      )
    ).toBe(true);
    expect(
      checkReleaseReadiness(tmpRepo).errors.some(
        (e) => e.includes('[Lockfile]') && e.includes('examples/angular/package-lock.json')
      )
    ).toBe(true);

    // 子项目锁文件 packages[""].license 篡改为 MIT、version 或依赖篡改
    const ngLockMut = JSON.parse(ngLockOrig) as {
      version: string;
      packages: Record<
        string,
        { license?: string; version?: string; dependencies?: Record<string, string> }
      >;
    };
    ngLockMut.packages['']!.license = 'MIT';
    fs.writeFileSync(ngLockPath, `${JSON.stringify(ngLockMut, null, 2)}\n`, 'utf8');
    expect(
      verifyRepository(tmpRepo).errors.some(
        (e) =>
          e.includes('[Lockfile]') &&
          e.includes('examples/angular/package-lock.json') &&
          e.includes('license')
      )
    ).toBe(true);
    expect(
      checkReleaseReadiness(tmpRepo).errors.some(
        (e) =>
          e.includes('[Lockfile]') &&
          e.includes('examples/angular/package-lock.json') &&
          e.includes('license')
      )
    ).toBe(true);

    ngLockMut.packages['']!.license = 'Apache-2.0';
    ngLockMut.packages['']!.dependencies!.rxjs = '9.9.9';
    fs.writeFileSync(ngLockPath, `${JSON.stringify(ngLockMut, null, 2)}\n`, 'utf8');
    expect(
      verifyRepository(tmpRepo).errors.some(
        (e) =>
          e.includes('[Lockfile]') &&
          e.includes('examples/angular/package-lock.json') &&
          e.includes('dependencies["rxjs"]')
      )
    ).toBe(true);
    expect(
      checkReleaseReadiness(tmpRepo).errors.some(
        (e) =>
          e.includes('[Lockfile]') &&
          e.includes('examples/angular/package-lock.json') &&
          e.includes('dependencies["rxjs"]')
      )
    ).toBe(true);
    fs.writeFileSync(ngLockPath, ngLockOrig, 'utf8');
  }, 15_000);

  it('rejects ignored Cursor templates and accepts the restored Git-visible copy in both gates (R1)', async () => {
    const tmpRepo = await createTempRepoCopy();
    // 真实 git 仓库中模板被 .gitignore 隐藏时，verifyRepository 与 checkReleaseReadiness 均报 [Git] 错误
    const initRes = spawnSync('git', ['init', '-q'], { cwd: tmpRepo, encoding: 'utf8' });
    expect(initRes.status).toBe(0);
    const gitignorePath = path.join(tmpRepo, '.gitignore');
    const gitignoreOrig = fs.readFileSync(gitignorePath, 'utf8');
    fs.writeFileSync(gitignorePath, `${gitignoreOrig}\nai/.cursor/\n`, 'utf8');
    expect(
      verifyRepository(tmpRepo).errors.some(
        (e) => e.includes('[Git]') && e.includes('lingxiao-frontend.mdc')
      )
    ).toBe(true);
    expect(
      checkReleaseReadiness(tmpRepo).errors.some(
        (e) => e.includes('[Git]') && e.includes('lingxiao-frontend.en.mdc')
      )
    ).toBe(true);
    fs.writeFileSync(gitignorePath, gitignoreOrig, 'utf8');
    expect(verifyRepository(tmpRepo).passed).toBe(true);
    expect(checkReleaseReadiness(tmpRepo).passed).toBe(true);
  }, 15_000);

  it('ignores framework build outputs in no-git fallback scan without skipping real source/doc encoding defects (R10-C)', async () => {
    const noGitDir = await createTempRepoCopy();
    expect(fs.existsSync(path.join(noGitDir, '.git'))).toBe(false);

    // 模拟构建后产物（CRLF、无末尾换行、压缩 .br 二进制）
    fs.writeFileSync(
      path.join(noGitDir, 'examples/react-next/next-env.d.ts'),
      '/// <reference types="next" />\r\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(noGitDir, 'examples/react-next/tsconfig.tsbuildinfo'),
      '{"version":"6.0.3"}',
      'utf8'
    );
    fs.mkdirSync(path.join(noGitDir, 'examples/svelte-kit/build/client'), { recursive: true });
    fs.writeFileSync(
      path.join(noGitDir, 'examples/svelte-kit/build/client/app.js.br'),
      Buffer.from([0x1b, 0xff, 0x00, 0x0d, 0x0a])
    );
    fs.mkdirSync(path.join(noGitDir, 'examples/angular/public'), { recursive: true });
    fs.writeFileSync(
      path.join(noGitDir, 'examples/angular/public/rules-index.json'),
      '{"rules":[]}',
      'utf8'
    );
    fs.mkdirSync(path.join(noGitDir, 'examples/angular/out-tsc'), { recursive: true });
    fs.writeFileSync(
      path.join(noGitDir, 'examples/angular/out-tsc/app.js'),
      'export {};\r\n',
      'utf8'
    );

    const postBuildRes = verifyRepository(noGitDir);
    expect(postBuildRes.errors).toEqual([]);
    expect(postBuildRes.passed).toBe(true);

    // 注入真实源码/文档编码缺陷（非构建产物的 .d.ts 含 CRLF + 新增文档含 UTF-8 BOM）仍须被无 Git 回退扫描检出
    fs.writeFileSync(
      path.join(noGitDir, 'examples/react-next/src/custom-types.d.ts'),
      'export type Sample = string;\r\n',
      'utf8'
    );
    fs.writeFileSync(
      path.join(noGitDir, 'docs/temp-bom-check.md'),
      Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('# BOM\n', 'utf8')])
    );
    const badRes = verifyRepository(noGitDir);
    expect(badRes.passed).toBe(false);
    expect(badRes.errors.some((e) => e.includes('[EOL]') && e.includes('custom-types.d.ts'))).toBe(
      true
    );
    expect(
      badRes.errors.some((e) => e.includes('[Encoding]') && e.includes('temp-bom-check.md'))
    ).toBe(true);
  });
});

describe('R2 delivery and CLI regression', () => {
  async function prepareDriftedGenerator() {
    const dir = await createTempRepoCopy();
    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
    const data = validateHandbook(dir).data;
    const files = [...buildExpectedArtifacts(data).keys()];
    const digest = () =>
      files.map((rel) =>
        crypto
          .createHash('sha256')
          .update(fs.readFileSync(path.join(dir, rel)))
          .digest('hex')
      );
    const clean = digest();
    fs.appendFileSync(path.join(dir, 'generated/rule-reference.en.md'), 'drift\n');
    const drift = digest();
    expect(drift).not.toEqual(clean);
    const run = (...args: string[]) =>
      spawnSync(process.execPath, ['scripts/generate.mjs', ...args], {
        cwd: dir,
        encoding: 'utf8'
      });
    return { run, digest, clean, drift };
  }

  it('rejects invalid generator arguments before writes', async () => {
    const { run, digest, drift } = await prepareDriftedGenerator();
    for (const args of [
      ['--chek'],
      [''],
      [' '],
      ['--check', '--check'],
      ['--check', '--bad'],
      ['--write']
    ]) {
      const res = run(...args);
      expect(res.status).toBe(1);
      expect(res.stderr).toContain('Usage:');
      expect(digest()).toEqual(drift);
    }
  });

  it('keeps --check read-only and repairs drift only on explicit generation', async () => {
    const { run, digest, clean, drift } = await prepareDriftedGenerator();
    const check = run('--check');
    expect(check.status).toBe(1);
    expect(check.stderr).toContain('[drifted]');
    expect(digest()).toEqual(drift);
    expect(run().status).toBe(0);
    expect(digest()).toEqual(clean);
  });

  it.each([
    'handbook/rules/api/FE-API-002.md',
    'scripts/ci-all.mjs',
    'examples/svelte-kit/src/routes/+page.svelte',
    'tests/unit/doc-examples.test.ts',
    'scripts/new-deliverable.mjs',
    'ai/.cursor/rules/lingxiao-frontend.mdc',
    'ai/.cursor/rules/lingxiao-frontend.en.mdc',
    'schemas/sources.schema.json',
    'site/.vitepress/config.mts',
    'fixtures/lint/manifest.json',
    'eslint.config.mjs'
  ])('rejects a hidden deliverable in both gates: %s', async (rel) => {
    const dir = await createTempRepoCopy();
    expect(spawnSync('git', ['init', '-q'], { cwd: dir }).status).toBe(0);
    if (rel === 'scripts/new-deliverable.mjs')
      fs.writeFileSync(path.join(dir, rel), 'export {};\n');
    fs.appendFileSync(path.join(dir, '.gitignore'), `\n/${rel}\n`);
    expect(fs.existsSync(path.join(dir, rel))).toBe(true);
    for (const result of [verifyRepository(dir), checkReleaseReadiness(dir)]) {
      expect(result.passed).toBe(false);
      expect(result.errors.some((e) => e.includes('[Git]') && e.includes(rel))).toBe(true);
    }
  });

  it('fails both CLI gates on a broken Git checkout without falling back to archive mode', async () => {
    const dir = await createTempRepoCopy();
    expect(spawnSync('git', ['init', '-q'], { cwd: dir }).status).toBe(0);
    fs.symlinkSync(path.join(repoRoot, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
    for (const script of ['verify-repo', 'check-release-readiness']) {
      const res = spawnSync(process.execPath, [`scripts/${script}.mjs`], {
        cwd: dir,
        encoding: 'utf8',
        env: { ...process.env, GIT_DIR: path.join(dir, 'absent') }
      });
      expect(res.status).toBe(1);
      expect(res.stderr).toContain('[Git]');
    }
  });
});

describe('R2 current source statistics', () => {
  const positions: [string, number][] = [
    ['README.md', 0],
    ['README.md', 1],
    ['README_EN.md', 0],
    ['docs/roadmap.md', 0],
    ['site/index.md', 0],
    ['site/en/index.md', 0]
  ];
  const claimPattern = /\d+ (?:条来源登记（[^）]+）|registered sources \([^)]+\))/g;
  function readRegistry(dir: string) {
    return JSON.parse(fs.readFileSync(path.join(dir, 'handbook/sources.json'), 'utf8')) as {
      sources: { verificationStatus: string; type: string }[];
    };
  }
  it.each(positions)('checks every field at %s occurrence %i', async (rel, position) => {
    const dir = await createTempRepoCopy();
    const { sources } = readRegistry(dir);
    const file = path.join(dir, rel);
    const text = fs.readFileSync(file, 'utf8');
    const match = [...text.matchAll(claimPattern)][position]!;
    const claim = match[0];
    const values = claim.match(/\d+/g)!.map(Number);
    expect(values).toHaveLength(4);
    const replaceCounts = (next: number[]) => {
      let i = 0;
      return claim.replace(/\d+/g, () => String(next[i++]));
    };
    const changes = values.map((_, i) =>
      replaceCounts(values.map((value, j) => (i === j ? value + 1 : value)))
    );
    changes.push(
      `1${claim}`,
      claim.replace(/，已核验 \d+ 条|, \d+ verified/, ''),
      '',
      replaceCounts([values[0]!, values[1]! - 1, values[2]! - 1, values[3]! + 1])
    );
    for (const changed of changes) {
      expect(changed).not.toBe(claim);
      fs.writeFileSync(
        file,
        text.slice(0, match.index) + changed + text.slice(match.index + claim.length)
      );
      const errors: string[] = [];
      validateSourceClaims(dir, sources, (e: string) => errors.push(e));
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(`[Stats] ${rel}`);
    }
    for (const result of [verifyRepository(dir), checkReleaseReadiness(dir)]) {
      expect(result.passed).toBe(false);
      expect(result.errors.some((e) => e.includes(`[Stats] ${rel}`))).toBe(true);
    }
  });
  it.each([
    ['missing rule', '、`FE-AGT-007`【强制】', ''],
    ['wrong level', '`FE-AGT-007`【强制】', '`FE-AGT-007`【推荐】'],
    ['duplicate chapter', '| 19 ', '| 07 ']
  ])('rejects a %s in the roadmap overview with a correct headline', async (_, before, after) => {
    const dir = await createTempRepoCopy();
    const file = path.join(dir, 'docs/roadmap.md');
    const roadmap = fs.readFileSync(file, 'utf8');
    expect(roadmap).toContain(before);
    fs.writeFileSync(file, roadmap.replace(before, after));
    const result = verifyRepository(dir);
    expect(result.passed).toBe(false);
    expect(result.errors.some((error: string) => error.includes('current rule overview'))).toBe(
      true
    );
  });
  it.each([
    ['verify:repo', verifyRepository],
    ['verify:release-readiness', checkReleaseReadiness]
  ] as const)(
    '%s accepts a changed external verification status only after synchronizing current claims and generated files',
    async (_, check) => {
      const dir = await createTempRepoCopy();
      const file = path.join(dir, 'handbook/sources.json');
      const registry = readRegistry(dir);
      const verified = registry.sources.filter(
        (src) => src.type !== 'LX' && src.verificationStatus === 'verified'
      );
      verified[0]!.verificationStatus = 'unreachable-at-verification';
      fs.writeFileSync(file, JSON.stringify(registry, null, 2) + '\n');
      const validation = validateHandbook(dir);
      expect(validation.valid).toBe(true);
      writeGeneratedArtifacts(dir, buildExpectedArtifacts(validation.data));
      const paths = new Set(positions.map(([rel]) => rel));
      const result = check(dir);
      expect(result.passed).toBe(false);
      expect(result.errors).toHaveLength(paths.size);
      for (const rel of paths)
        expect(result.errors.some((e: string) => e.includes(`[Stats] ${rel}`))).toBe(true);
      for (const rel of paths) {
        const target = path.join(dir, rel);
        const text = fs.readFileSync(target, 'utf8');
        fs.writeFileSync(
          target,
          text.replace(claimPattern, (claim) =>
            claim.replace(/已核验 \d+ 条|\d+ verified/, (field) =>
              field.replace(/\d+/, String(verified.length - 1))
            )
          )
        );
      }
      expect(check(dir)).toMatchObject({ passed: true, errors: [] });
    }
  );
});
