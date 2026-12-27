import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';
import ts from 'typescript';
import { validateHandbook } from './rule-validator.mjs';

const TOOL_NORMALIZE_MAP = new Map([
  ['eslint', 'eslint'],
  ['typescript-eslint', 'eslint'],
  ['eslint-plugin-react-hooks', 'eslint'],
  ['eslint-plugin-vue', 'eslint'],
  // 子项目自带配置（examples/angular、examples/svelte-kit 各自锁定插件版本），
  // 必须用子项目自己的 ESLint 实例与配置核对，不能拿根仓配置顶替。
  ['angular-eslint', 'angular-eslint'],
  ['eslint-plugin-svelte', 'eslint-plugin-svelte'],
  ['stylelint', 'stylelint'],
  // 本地 Node 脚本检查器（如 FE-ENG-001 的 engines/锁文件检查）：真跑脚本、看退出码与诊断行数
  ['node-script', 'node-script']
]);

function normalizeToolName(tool) {
  if (typeof tool !== 'string') return null;
  return TOOL_NORMALIZE_MAP.get(tool.trim().toLowerCase()) ?? null;
}

/**
 * 真跑一个 node-script 检查器：node <configRef> <目标目录>。
 * 诊断计数 = 输出里以「<规则ID>:」开头的行数（脚本约定每项问题一行、带规则 ID 前缀），
 * 合规时退出码须为 0 且零诊断行，违规时退出码非零且诊断行数与登记一致。
 */
function runNodeScriptChecker(repoRoot, checker, targetDir) {
  const scriptAbs = path.resolve(repoRoot, checker?.configRef ?? '');
  if (!checker?.configRef || !fs.existsSync(scriptAbs)) {
    return { ok: false, error: `node-script checker script not found: ${checker?.configRef}` };
  }
  let stdout;
  let stderr = '';
  let exitCode = 0;
  try {
    stdout = execFileSync(process.execPath, [scriptAbs, targetDir], {
      cwd: repoRoot,
      encoding: 'utf8'
    });
  } catch (error) {
    exitCode = typeof error.status === 'number' ? error.status : 1;
    stdout = error.stdout?.toString() ?? '';
    stderr = error.stderr?.toString() ?? '';
  }
  const diagnosticLines = `${stdout}\n${stderr}`
    .split('\n')
    .filter((line) => /^FE-[A-Z][A-Z0-9]*-[0-9]{3}:/.test(line.trim()));
  return { ok: true, exitCode, diagnosticCount: diagnosticLines.length, stdout, stderr };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractEslintSeverity(ruleEntry) {
  if (ruleEntry === undefined) return null;
  const raw = Array.isArray(ruleEntry) ? ruleEntry[0] : ruleEntry;
  if (raw === 2 || raw === 'error') return 2;
  if (raw === 1 || raw === 'warn') return 1;
  if (raw === 0 || raw === 'off') return 0;
  return null;
}

function extractEslintRuleOptions(ruleEntry) {
  if (!Array.isArray(ruleEntry) || ruleEntry.length < 2) return null;
  return ruleEntry[1];
}

function isStylelintRuleEnabled(ruleEntry) {
  if (ruleEntry === null || ruleEntry === undefined || ruleEntry === false) return false;
  if (Array.isArray(ruleEntry)) {
    return ruleEntry[0] !== null && ruleEntry[0] !== false;
  }
  return true;
}

function extractStylelintSecondaryOptions(ruleEntry) {
  if (!Array.isArray(ruleEntry) || ruleEntry.length < 2) return null;
  return isPlainObject(ruleEntry[1]) ? ruleEntry[1] : null;
}

function extractStylelintSeverity(ruleEntry) {
  if (!isStylelintRuleEnabled(ruleEntry)) return null;
  const secondary = extractStylelintSecondaryOptions(ruleEntry);
  if (secondary && typeof secondary.severity === 'string') {
    return secondary.severity;
  }
  return 'error';
}

function matchesRequiredOptionSubset(actualOptions, requiredOptions) {
  if (!isPlainObject(requiredOptions)) return { ok: true, mismatches: [] };
  const mismatches = [];
  if (!isPlainObject(actualOptions)) {
    mismatches.push(
      `expected options object containing ${JSON.stringify(requiredOptions)}, got ${JSON.stringify(actualOptions)}`
    );
    return { ok: false, mismatches };
  }
  for (const [key, expectedVal] of Object.entries(requiredOptions)) {
    const actualVal = actualOptions[key];
    if (Array.isArray(expectedVal)) {
      if (!Array.isArray(actualVal)) {
        mismatches.push(`option "${key}" expected array, got ${JSON.stringify(actualVal)}`);
      } else {
        for (const item of expectedVal) {
          if (!actualVal.includes(item)) {
            mismatches.push(
              `option "${key}" missing required entry ${JSON.stringify(item)} (actual: ${JSON.stringify(actualVal)})`
            );
          }
        }
      }
    } else if (actualVal !== expectedVal) {
      mismatches.push(
        `option "${key}" expected ${JSON.stringify(expectedVal)}, got ${JSON.stringify(actualVal)}`
      );
    }
  }
  return { ok: mismatches.length === 0, mismatches };
}

function normalizeFsPath(filePath) {
  const resolved = path.resolve(filePath);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function findMatchingFiles(dir, repoRoot, predicate) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findMatchingFiles(abs, repoRoot, predicate));
    } else if (entry.isFile()) {
      const rel = path.relative(repoRoot, abs).replace(/\\/g, '/');
      if (predicate(rel)) {
        results.push(rel);
      }
    }
  }
  return results;
}

/**
 * 仓库物理源代码范围目录映射（仅描述源码类别与目录，不复制任何正式规则字典）。
 * 规则所需的目标类别由 handbook/rules/*.md 的 scope 与 checker.targetScopes 唯一声明。
 */
const SOURCE_SCOPE_DEFINITIONS = new Map([
  [
    'app-ts',
    {
      id: 'app-ts',
      description: 'examples/rule-explorer/src/**/*.ts',
      matchesPath: (relPosix) =>
        /^examples\/rule-explorer\/src\/.+\.ts$/.test(relPosix) && !relPosix.endsWith('.d.ts'),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(
          path.join(repoRoot, 'examples/rule-explorer/src'),
          repoRoot,
          (rel) => /^examples\/rule-explorer\/src\/.+\.ts$/.test(rel) && !rel.endsWith('.d.ts')
        ).length > 0
    }
  ],
  [
    'unit-test-ts',
    {
      id: 'unit-test-ts',
      description: 'tests/unit/**/*.ts',
      matchesPath: (relPosix) => /^tests\/unit\/.+\.ts$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'tests/unit'), repoRoot, (rel) =>
          /^tests\/unit\/.+\.ts$/.test(rel)
        ).length > 0
    }
  ],
  [
    'e2e-test-ts',
    {
      id: 'e2e-test-ts',
      description: 'tests/e2e/**/*.ts',
      matchesPath: (relPosix) => /^tests\/e2e\/.+\.ts$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'tests/e2e'), repoRoot, (rel) =>
          /^tests\/e2e\/.+\.ts$/.test(rel)
        ).length > 0
    }
  ],
  [
    'node-js-scripts',
    {
      id: 'node-js-scripts',
      description: 'scripts/**/*.mjs or root *.mjs',
      matchesPath: (relPosix) =>
        /^scripts\/.+\.mjs$/.test(relPosix) || /^[^/]+\.mjs$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'scripts'), repoRoot, (rel) =>
          /^scripts\/.+\.mjs$/.test(rel)
        ).length > 0
    }
  ],
  [
    'app-css',
    {
      id: 'app-css',
      description: 'examples/rule-explorer/src/**/*.css',
      matchesPath: (relPosix) => /^examples\/rule-explorer\/src\/.+\.css$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'examples/rule-explorer/src'), repoRoot, (rel) =>
          /^examples\/rule-explorer\/src\/.+\.css$/.test(rel)
        ).length > 0
    }
  ],
  [
    'react-tsx',
    {
      id: 'react-tsx',
      description: 'examples/react-next/src/**/*.tsx',
      matchesPath: (relPosix) => /^examples\/react-next\/src\/.+\.tsx$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'examples/react-next/src'), repoRoot, (rel) =>
          /^examples\/react-next\/src\/.+\.tsx$/.test(rel)
        ).length > 0
    }
  ],
  [
    'vue-sfc',
    {
      id: 'vue-sfc',
      description: 'examples/vue-nuxt/**/*.vue',
      matchesPath: (relPosix) => /^examples\/vue-nuxt\/.+\.vue$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'examples/vue-nuxt'), repoRoot, (rel) =>
          /^examples\/vue-nuxt\/(?!node_modules\/|\.nuxt\/|\.output\/).+\.vue$/.test(rel)
        ).length > 0
    }
  ],
  [
    'angular-ts',
    {
      id: 'angular-ts',
      description:
        'examples/angular/src/**/*.ts (含内联模板) 与 examples/angular/src/**/*.html 模板',
      matchesPath: (relPosix) => /^examples\/angular\/src\/.+\.(ts|html)$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'examples/angular/src'), repoRoot, (rel) =>
          /^examples\/angular\/src\/.+\.ts$/.test(rel)
        ).length > 0
    }
  ],
  [
    'svelte-sfc',
    {
      id: 'svelte-sfc',
      description: 'examples/svelte-kit/src/**/*.svelte',
      matchesPath: (relPosix) => /^examples\/svelte-kit\/src\/.+\.svelte$/.test(relPosix),
      hasFilesInRepo: (repoRoot) =>
        findMatchingFiles(path.join(repoRoot, 'examples/svelte-kit/src'), repoRoot, (rel) =>
          /^examples\/svelte-kit\/src\/.+\.svelte$/.test(rel)
        ).length > 0
    }
  ],
  [
    'repo-root',
    {
      id: 'repo-root',
      description: 'package.json (repository root manifest)',
      matchesPath: (relPosix) => relPosix === 'package.json',
      hasFilesInRepo: (repoRoot) => fs.existsSync(path.join(repoRoot, 'package.json'))
    }
  ]
]);

function resolveTargetScopeLabel(relPath) {
  const norm = relPath.replace(/\\/g, '/');
  for (const [scopeId, def] of SOURCE_SCOPE_DEFINITIONS.entries()) {
    if (def.matchesPath(norm)) {
      return scopeId;
    }
  }
  return 'unclassified';
}

function inferRequiredTargetScopes(ruleScope, checker, repoRoot) {
  const required = new Set();
  const normTool = normalizeToolName(checker.tool);
  const rawTool = typeof checker.tool === 'string' ? checker.tool.trim().toLowerCase() : '';
  const languages = Array.isArray(ruleScope?.languages) ? ruleScope.languages : [];
  const hosts = Array.isArray(ruleScope?.hosts) ? ruleScope.hosts : [];
  const phases = Array.isArray(ruleScope?.phases) ? ruleScope.phases : [];

  if (rawTool === 'eslint-plugin-react-hooks') {
    required.add('react-tsx');
  } else if (rawTool === 'eslint-plugin-vue') {
    required.add('vue-sfc');
  } else if (rawTool === 'angular-eslint') {
    required.add('angular-ts');
  } else if (rawTool === 'eslint-plugin-svelte') {
    required.add('svelte-sfc');
  } else if (normTool === 'eslint') {
    if (languages.includes('typescript')) {
      if (
        (hosts.includes('browser') || hosts.includes('universal')) &&
        (phases.includes('authoring') ||
          phases.includes('build') ||
          phases.includes('client-runtime'))
      ) {
        required.add('app-ts');
      }
      if (phases.includes('test')) {
        required.add('unit-test-ts');
      }
    }
    if (languages.includes('javascript') && !checker.requireTypeInfo) {
      if (hosts.includes('node') || hosts.includes('universal')) {
        required.add('node-js-scripts');
      }
    }
  } else if (normTool === 'stylelint') {
    if (languages.includes('css')) {
      required.add('app-css');
    }
  }

  return [...required].filter((scopeId) => {
    const def = SOURCE_SCOPE_DEFINITIONS.get(scopeId);
    return def ? def.hasFilesInRepo(repoRoot) : false;
  });
}

function resolveProjectConfigPaths(projectOption, tsconfigRootDir, absTarget) {
  if (projectOption === true) {
    const found = ts.findConfigFile(path.dirname(absTarget), ts.sys.fileExists, 'tsconfig.json');
    return found ? [path.resolve(found)] : [];
  }
  const rawList =
    typeof projectOption === 'string'
      ? [projectOption]
      : Array.isArray(projectOption)
        ? projectOption.filter((p) => typeof p === 'string')
        : [];
  return rawList.map((entry) =>
    path.isAbsolute(entry) ? path.resolve(entry) : path.resolve(tsconfigRootDir, entry)
  );
}

/**
 * 为使用 parserOptions.project 的 TypeScript 目标路径构建全新的内存 TypeScript Program，
 * 将目标文件源码替换为 probeCode（其余文件与编译选项仍严格来自目标真实 tsconfig），
 * 从而在 CI=true（typescript-estree singleRun 自动推断开启）与普通环境下均保证 lintText
 * 实际解析并类型检查传入的内存违规文本，绝不回读磁盘内容或复用过期 Program。
 */
function buildInMemoryProbePrograms(
  parserOpts,
  absTarget,
  probeCode,
  repoRoot,
  programCache,
  lastProbedTargetCache
) {
  const tsconfigRootDir =
    typeof parserOpts?.tsconfigRootDir === 'string' && parserOpts.tsconfigRootDir.length > 0
      ? path.resolve(parserOpts.tsconfigRootDir)
      : path.resolve(repoRoot);
  const configPaths = resolveProjectConfigPaths(parserOpts?.project, tsconfigRootDir, absTarget);
  if (configPaths.length === 0) {
    return {
      ok: false,
      error: `No TypeScript project config path resolved for "${path.relative(repoRoot, absTarget).replace(/\\/g, '/')}"`
    };
  }

  const canonicalTarget = normalizeFsPath(absTarget);
  const programs = [];
  let targetMatchedInAnyProgram = false;

  for (const configPath of configPaths) {
    const readResult = ts.readConfigFile(configPath, ts.sys.readFile);
    if (readResult.error) {
      return {
        ok: false,
        error: `Failed to read tsconfig "${path.relative(repoRoot, configPath).replace(/\\/g, '/')}": ${ts.flattenDiagnosticMessageText(readResult.error.messageText, '\n')}`
      };
    }
    const parsed = ts.parseJsonConfigFileContent(
      readResult.config,
      ts.sys,
      path.dirname(configPath),
      undefined,
      configPath
    );
    if (parsed.errors.length > 0) {
      return {
        ok: false,
        error: `Failed to parse tsconfig "${path.relative(repoRoot, configPath).replace(/\\/g, '/')}": ${parsed.errors
          .map((e) => ts.flattenDiagnosticMessageText(e.messageText, '\n'))
          .join('; ')}`
      };
    }

    const host = ts.createCompilerHost(parsed.options, true);
    const origReadFile = host.readFile.bind(host);
    const origGetSourceFile = host.getSourceFile.bind(host);
    const prevProgram = programCache?.get(configPath);
    const prevProbedTarget = lastProbedTargetCache?.get(configPath);

    host.readFile = (fileName) => {
      if (normalizeFsPath(fileName) === canonicalTarget) {
        return probeCode;
      }
      return origReadFile(fileName);
    };
    host.getSourceFile = (
      fileName,
      languageVersionOrOptions,
      onError,
      shouldCreateNewSourceFile
    ) => {
      const norm = normalizeFsPath(fileName);
      if (norm === canonicalTarget) {
        return ts.createSourceFile(fileName, probeCode, languageVersionOrOptions, true);
      }
      // 仅复用未改动的基础库与其余源码 AST；上一次探针改写过的目标文件必须重新读取真实磁盘源码
      if (!shouldCreateNewSourceFile && prevProgram && norm !== prevProbedTarget) {
        const cached = prevProgram.getSourceFile(fileName);
        if (cached) {
          return cached;
        }
      }
      return origGetSourceFile(
        fileName,
        languageVersionOrOptions,
        onError,
        shouldCreateNewSourceFile
      );
    };

    const program = ts.createProgram(parsed.fileNames, parsed.options, host, prevProgram);
    if (programCache) {
      programCache.set(configPath, program);
    }
    if (lastProbedTargetCache) {
      lastProbedTargetCache.set(configPath, canonicalTarget);
    }
    const matchedSf =
      program.getSourceFile(absTarget) ??
      program.getSourceFiles().find((sf) => normalizeFsPath(sf.fileName) === canonicalTarget);

    if (matchedSf) {
      if (matchedSf.text !== probeCode) {
        return {
          ok: false,
          error: `In-memory TypeScript Program did not bind probe text for "${path.relative(repoRoot, absTarget).replace(/\\/g, '/')}"`
        };
      }
      targetMatchedInAnyProgram = true;
    }
    programs.push(program);
  }

  if (!targetMatchedInAnyProgram) {
    return {
      ok: false,
      error: `Target "${path.relative(repoRoot, absTarget).replace(/\\/g, '/')}" is not included in configured tsconfig(s): ${configPaths.map((p) => path.relative(repoRoot, p).replace(/\\/g, '/')).join(', ')}`
    };
  }

  return { ok: true, programs };
}

/**
 * 为受测生产源码路径提供零副作用的内存违规探针代码。
 * 用于证明默认生产配置不仅静态声明了规则，而且在真实路径上确实能触发预期错误诊断。
 */
function getProductionProbe(tool, ruleKey) {
  if (tool === 'eslint' && ruleKey === 'no-unsafe-finally') {
    return {
      code: [
        'export function __probeUnsafeFinally() {',
        '  try {',
        '    return 1;',
        '  } finally {',
        '    return 2;',
        '  }',
        '}',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [5]
    };
  }
  if (tool === 'eslint' && ruleKey === '@typescript-eslint/no-floating-promises') {
    return {
      code: [
        'export function __probeFloatingPromises(): void {',
        '  Promise.resolve(1);',
        '  void Promise.resolve(2);',
        '}',
        ''
      ].join('\n'),
      expectedCount: 2,
      expectedLines: [2, 3]
    };
  }
  if (tool === 'stylelint' && ruleKey === 'declaration-block-no-duplicate-properties') {
    return {
      code: [
        '.__probe-fallback {',
        '  min-height: 100vh;',
        '  min-height: 100dvh;',
        '}',
        '.__probe-same-value {',
        '  color: #111111;',
        '  color: #111111;',
        '}',
        '.__probe-nonconsecutive {',
        '  padding: 1rem;',
        '  margin: 0;',
        '  padding: 2rem;',
        '}',
        ''
      ].join('\n'),
      expectedCount: 2,
      expectedLines: [6, 10]
    };
  }
  if (tool === 'eslint' && ruleKey === 'eqeqeq') {
    return {
      code: [
        'export function __probeEqeqeq(a, b) {',
        '  const okNull = a == null;',
        '  const badEq = a == b;',
        '  return okNull && badEq;',
        '}',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [3]
    };
  }
  if (tool === 'eslint' && ruleKey === '@typescript-eslint/no-explicit-any') {
    return {
      code: [
        'export function __probeExplicitAny(value: any): number {',
        '  return Number(value);',
        '}',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [1]
    };
  }
  if (tool === 'eslint' && ruleKey === 'react-hooks/rules-of-hooks') {
    return {
      code: [
        "import { useState } from 'react';",
        'export function __ProbeBadHook({ flag }: { flag: boolean }) {',
        '  if (flag) {',
        '    const [v] = useState(0);',
        '    return v;',
        '  }',
        '  return 0;',
        '}',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [4]
    };
  }
  if (tool === 'eslint' && ruleKey === 'react-hooks/exhaustive-deps') {
    return {
      code: [
        "import { useEffect } from 'react';",
        'export function __ProbeMissingDep({ id }: { id: string }) {',
        '  useEffect(() => {',
        '    document.title = id;',
        '  }, []);',
        '  return null;',
        '}',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [5]
    };
  }
  if (tool === 'eslint' && ruleKey === 'vue/no-side-effects-in-computed-properties') {
    return {
      code: [
        '<script setup lang="ts">',
        "import { computed, ref } from 'vue';",
        'const count = ref(0);',
        'const bad = computed(() => {',
        '  count.value += 1;',
        '  return count.value;',
        '});',
        '</script>',
        '<template><p>{{ bad }}</p></template>',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [5]
    };
  }
  if (tool === 'eslint' && ruleKey === 'vue/no-mutating-props') {
    return {
      code: [
        '<script setup lang="ts">',
        'const props = defineProps<{ title: string }>();',
        'function mutate() {',
        "  props.title = 'mutated';",
        '}',
        '</script>',
        '<template><button type="button" @click="mutate">{{ props.title }}</button></template>',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [4]
    };
  }
  if (tool === 'stylelint' && ruleKey === 'declaration-block-no-shorthand-property-overrides') {
    return {
      code: [
        '.__probe-shorthand-override {',
        '  padding-left: 1rem;',
        '  padding: 0.5rem;',
        '}',
        ''
      ].join('\n'),
      expectedCount: 1,
      expectedLines: [3]
    };
  }
  return null;
}

async function importFreshModule(absPath) {
  const url = `${pathToFileURL(absPath).href}?bust=${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return import(url);
}

/**
 * 子项目检查器登记：工具 -> 子项目配置与夹具虚拟落点。
 * 夹具文件本体仍放在 fixtures/lint/ 与其他夹具同处管理；真跑时把内容以
 * 子项目 src 下的虚拟路径喂给子项目自己的 ESLint 实例（lintText，不落盘），
 * 这样 files 模式、模板解析器与插件版本都与子项目生产配置完全一致。
 */
const SUBPROJECT_CHECKERS = new Map([
  [
    'angular-eslint',
    {
      configRef: 'examples/angular/eslint.config.mjs',
      cwdRel: 'examples/angular',
      virtualFixtureRel: 'examples/angular/src/__lingxiao_fixture__.html'
    }
  ],
  [
    'eslint-plugin-svelte',
    {
      configRef: 'examples/svelte-kit/eslint.config.mjs',
      cwdRel: 'examples/svelte-kit',
      virtualFixtureRel: 'examples/svelte-kit/src/__lingxiao_fixture__.svelte'
    }
  ]
]);

/**
 * 执行从 handbook 正式规则 -> 夹具清单 -> 默认生产配置 -> 夹具配置的全链路双向结构化验证。
 *
 * @param {{
 *   repoRoot: string;
 *   manifest?: Array<{
 *     id: string;
 *     ruleId: string;
 *     tool: string;
 *     file: string;
 *     expectation: string;
 *     expectedRule: string;
 *     expectedCount: number;
 *     requireTypeInfo?: boolean;
 *   }>;
 *   eslintConfig?: ReadonlyArray<Record<string, unknown>>;
 *   eslintProdConfig?: ReadonlyArray<Record<string, unknown>>;
 *   stylelintConfig?: Record<string, unknown>;
 *   stylelintProdConfig?: Record<string, unknown>;
 *   handbookRules?: ReadonlyArray<{
 *     relPath: string;
 *     metadata: Record<string, unknown>;
 *   }>;
 *   skipHandbookCheck?: boolean;
 *   skipProductionChecks?: boolean;
 * }} options
 */
export async function verifyLintFixtures({
  repoRoot,
  manifest,
  eslintConfig,
  eslintProdConfig,
  stylelintConfig,
  stylelintProdConfig,
  handbookRules,
  skipHandbookCheck = false,
  skipProductionChecks = false
}) {
  const failures = [];
  const reports = [];
  const prodReports = [];

  // 1. 从 handbook/ 唯一事实源加载需要静态检查的正式规则（禁止维护第二套静态规则字典）
  let formalRules = handbookRules ?? null;
  if (!skipHandbookCheck && !formalRules) {
    const validation = validateHandbook(repoRoot, { checkFileRefs: true });
    if (!validation.valid) {
      for (const err of validation.errors) {
        failures.push(
          `[Handbook] ${err.file}${err.ruleId ? ` [${err.ruleId}]` : ''}: ${err.message}`
        );
      }
      return { passed: false, failures, reports, prodReports };
    }
    formalRules = validation.data.rules;
  }

  // 构建受控静态规则索引
  const staticRuleMap = new Map();
  if (Array.isArray(formalRules)) {
    for (const parsed of formalRules) {
      const meta = parsed.metadata;
      if (!isPlainObject(meta) || typeof meta.id !== 'string') continue;
      const verification = isPlainObject(meta.verification) ? meta.verification : {};
      const methods = Array.isArray(verification.methods) ? verification.methods : [];
      const checkers = Array.isArray(verification.checkers) ? verification.checkers : [];
      const fixtures = Array.isArray(verification.fixtures) ? verification.fixtures : [];

      if (methods.includes('static') || checkers.length > 0) {
        staticRuleMap.set(meta.id, {
          ruleId: meta.id,
          relPath: parsed.relPath,
          level: meta.level,
          scope: isPlainObject(meta.scope) ? meta.scope : null,
          checkers,
          fixtures
        });
      }
    }
  }

  // 2. 读取并校验 fixtures/lint/manifest.json 结构与不变量
  let entries = manifest;
  if (!entries) {
    const manifestPath = path.join(repoRoot, 'fixtures/lint/manifest.json');
    if (!fs.existsSync(manifestPath)) {
      failures.push('[Manifest] Missing fixtures/lint/manifest.json');
      return { passed: false, failures, reports, prodReports };
    }
    try {
      const parsedManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      entries = parsedManifest?.fixtures;
    } catch (error) {
      failures.push(
        `[Manifest] Failed to parse fixtures/lint/manifest.json: ${error instanceof Error ? error.message : String(error)}`
      );
      return { passed: false, failures, reports, prodReports };
    }
  }

  if (!Array.isArray(entries) || entries.length === 0) {
    failures.push('[Manifest] Fixture manifest must contain at least one fixture entry');
    return { passed: false, failures, reports, prodReports };
  }

  const seenFixtureIds = new Set();
  const seenFixtureFiles = new Set();
  const manifestByFile = new Map();
  const matchedCheckerByEntryId = new Map();

  for (const entry of entries) {
    if (!isPlainObject(entry)) {
      failures.push('[Manifest] Every fixture entry must be an object');
      continue;
    }
    const id = typeof entry.id === 'string' && entry.id.trim().length > 0 ? entry.id : null;
    if (!id) {
      failures.push('[Manifest] Fixture entry missing valid string id');
      continue;
    }
    if (seenFixtureIds.has(id)) {
      failures.push(`[Manifest] Duplicate fixture id "${id}"`);
    }
    seenFixtureIds.add(id);

    if (typeof entry.file !== 'string' || entry.file.trim().length === 0) {
      failures.push(`[${id}] Fixture entry missing valid file path`);
    } else {
      const normFile = entry.file.replace(/\\/g, '/');
      if (seenFixtureFiles.has(normFile)) {
        failures.push(`[${id}] Duplicate fixture file in manifest: ${normFile}`);
      }
      seenFixtureFiles.add(normFile);
      manifestByFile.set(normFile, entry);
    }

    const normTool = normalizeToolName(entry.tool);
    if (!normTool) {
      failures.push(`[${id}] Unsupported fixture tool "${String(entry.tool)}"`);
    }

    if (entry.expectation !== 'compliant' && entry.expectation !== 'violation') {
      failures.push(
        `[${id}] Invalid fixture expectation "${String(entry.expectation)}" (must be "compliant" or "violation")`
      );
    }

    if (
      typeof entry.expectedCount !== 'number' ||
      !Number.isInteger(entry.expectedCount) ||
      entry.expectedCount < 0
    ) {
      failures.push(
        `[${id}] Invalid expectedCount "${String(entry.expectedCount)}" (must be a non-negative integer)`
      );
    } else {
      if (entry.expectation === 'compliant' && entry.expectedCount !== 0) {
        failures.push(
          `[${id}] Contradictory fixture declaration: compliant fixture must have expectedCount === 0, got ${entry.expectedCount}`
        );
      }
      if (entry.expectation === 'violation' && entry.expectedCount < 1) {
        failures.push(
          `[${id}] Contradictory fixture declaration: violation fixture must have expectedCount >= 1, got ${entry.expectedCount}`
        );
      }
    }

    if (typeof entry.expectedRule !== 'string' || entry.expectedRule.trim().length === 0) {
      failures.push(`[${id}] Fixture entry missing valid expectedRule`);
    }

    // 双向核对：manifest -> handbook 正式规则元数据
    if (!skipHandbookCheck) {
      const formal = typeof entry.ruleId === 'string' ? staticRuleMap.get(entry.ruleId) : null;
      if (!formal) {
        failures.push(
          `[${id}] Manifest fixture references unknown or non-static ruleId "${String(entry.ruleId)}"`
        );
        continue;
      }

      const matchingChecker = formal.checkers.find(
        (c) => normalizeToolName(c.tool) === normTool && c.ruleKey === entry.expectedRule
      );
      if (!matchingChecker) {
        failures.push(
          `[${id}] Manifest fixture (${entry.tool}:${entry.expectedRule}) does not match any checker declared in ${entry.ruleId}`
        );
      } else {
        matchedCheckerByEntryId.set(id, matchingChecker);
        if (matchingChecker.requireTypeInfo === true && entry.requireTypeInfo !== true) {
          failures.push(
            `[${id}] Checker ${matchingChecker.ruleKey} in ${entry.ruleId} requires TypeScript type info, but manifest entry does not set requireTypeInfo: true`
          );
        }
      }

      if (typeof entry.file === 'string') {
        const normFile = entry.file.replace(/\\/g, '/');
        if (!formal.fixtures.includes(normFile)) {
          failures.push(
            `[${id}] Manifest fixture file "${normFile}" is not registered in ${entry.ruleId} verification.fixtures`
          );
        }
      }
    }
  }

  // 反向核对：handbook 正式规则 -> manifest 完整性（不依赖写死“共 7 个夹具”）
  if (!skipHandbookCheck) {
    for (const [ruleId, info] of staticRuleMap.entries()) {
      for (const fixtureFile of info.fixtures) {
        const manifestEntry = manifestByFile.get(fixtureFile);
        if (!manifestEntry) {
          failures.push(
            `[Mapping] Handbook rule ${ruleId} references fixture "${fixtureFile}", which is missing from fixtures/lint/manifest.json`
          );
        } else if (manifestEntry.ruleId !== ruleId) {
          failures.push(
            `[Mapping] Fixture "${fixtureFile}" is declared under ${ruleId} in handbook, but bound to "${manifestEntry.ruleId}" in manifest.json`
          );
        }
      }

      for (const checker of info.checkers) {
        const normTool = normalizeToolName(checker.tool);
        if (!normTool) {
          failures.push(
            `[Mapping] Handbook rule ${ruleId} declares unsupported checker tool "${checker.tool}"`
          );
          continue;
        }
        const boundEntries = entries.filter(
          (e) =>
            isPlainObject(e) &&
            e.ruleId === ruleId &&
            normalizeToolName(e.tool) === normTool &&
            e.expectedRule === checker.ruleKey
        );
        const hasCompliant = boundEntries.some((e) => e.expectation === 'compliant');
        const hasViolation = boundEntries.some((e) => e.expectation === 'violation');
        if (!hasCompliant) {
          failures.push(
            `[Mapping] Handbook rule ${ruleId} checker (${checker.tool}:${checker.ruleKey}) is missing a compliant fixture in fixtures/lint/manifest.json`
          );
        }
        if (!hasViolation) {
          failures.push(
            `[Mapping] Handbook rule ${ruleId} checker (${checker.tool}:${checker.ruleKey}) is missing a violation fixture in fixtures/lint/manifest.json`
          );
        }
      }
    }
  }

  // 3. 动态加载目标仓库的真实默认配置与夹具配置（避免跨目录/进程缓存污染）
  let resolvedEslintProdConfig = eslintProdConfig;
  let resolvedEslintFixtureConfig = eslintConfig;
  let resolvedStylelintProdConfig = stylelintProdConfig;
  let resolvedStylelintFixtureConfig = stylelintConfig;

  const needsEslint =
    entries.some((e) => isPlainObject(e) && normalizeToolName(e.tool) === 'eslint') ||
    [...staticRuleMap.values()].some((r) =>
      r.checkers.some((c) => normalizeToolName(c.tool) === 'eslint')
    );
  const needsStylelint =
    entries.some((e) => isPlainObject(e) && normalizeToolName(e.tool) === 'stylelint') ||
    [...staticRuleMap.values()].some((r) =>
      r.checkers.some((c) => normalizeToolName(c.tool) === 'stylelint')
    );

  const needsEslintProd = needsEslint && !skipProductionChecks && !resolvedEslintProdConfig;
  const needsEslintFixture = needsEslint && !resolvedEslintFixtureConfig;
  if (needsEslintProd || needsEslintFixture) {
    const eslintCfgPath = path.join(repoRoot, 'eslint.config.mjs');
    if (!fs.existsSync(eslintCfgPath)) {
      failures.push(`[Config] Missing ESLint config file: ${eslintCfgPath}`);
      return { passed: false, failures, reports, prodReports };
    }
    try {
      const mod = await importFreshModule(eslintCfgPath);
      if (needsEslintProd) {
        resolvedEslintProdConfig = mod.default;
      }
      if (needsEslintFixture) {
        if (typeof mod.createEslintConfig === 'function') {
          resolvedEslintFixtureConfig = mod.createEslintConfig({ includeViolations: true });
        } else {
          resolvedEslintFixtureConfig = mod.default;
        }
      }
    } catch (error) {
      failures.push(
        `[Config] Failed to load eslint.config.mjs: ${error instanceof Error ? error.message : String(error)}`
      );
      return { passed: false, failures, reports, prodReports };
    }
  }

  const needsStylelintProd =
    needsStylelint && !skipProductionChecks && !resolvedStylelintProdConfig;
  const needsStylelintFixture = needsStylelint && !resolvedStylelintFixtureConfig;
  if (needsStylelintProd || needsStylelintFixture) {
    const stylelintCfgPath = path.join(repoRoot, 'stylelint.config.mjs');
    if (!fs.existsSync(stylelintCfgPath)) {
      failures.push(`[Config] Missing Stylelint config file: ${stylelintCfgPath}`);
      return { passed: false, failures, reports, prodReports };
    }
    try {
      const mod = await importFreshModule(stylelintCfgPath);
      if (needsStylelintProd) {
        resolvedStylelintProdConfig = mod.default;
      }
      if (needsStylelintFixture) {
        if (typeof mod.createStylelintConfig === 'function') {
          resolvedStylelintFixtureConfig = mod.createStylelintConfig({ includeViolations: true });
        } else {
          resolvedStylelintFixtureConfig = mod.default;
        }
      }
    } catch (error) {
      failures.push(
        `[Config] Failed to load stylelint.config.mjs: ${error instanceof Error ? error.message : String(error)}`
      );
      return { passed: false, failures, reports, prodReports };
    }
  }

  const prodEslint =
    needsEslint && resolvedEslintProdConfig
      ? new ESLint({
          cwd: repoRoot,
          overrideConfigFile: true,
          overrideConfig: resolvedEslintProdConfig
        })
      : null;

  const fixtureEslint =
    needsEslint && resolvedEslintFixtureConfig
      ? new ESLint({
          cwd: repoRoot,
          overrideConfigFile: true,
          overrideConfig: resolvedEslintFixtureConfig
        })
      : null;

  // 子项目检查器：按工具懒加载子项目自己的配置与 ESLint 实例。
  // 加载失败（如临时仓副本未链接子项目 node_modules）记为结构化失败并继续其余核对，不中断全链路。
  const subprojectEslintCache = new Map();
  const loadSubprojectEslint = async (tool) => {
    if (subprojectEslintCache.has(tool)) return subprojectEslintCache.get(tool);
    const def = SUBPROJECT_CHECKERS.get(tool);
    let loaded;
    try {
      const mod = await importFreshModule(path.join(repoRoot, def.configRef));
      loaded = {
        ok: true,
        def,
        eslint: new ESLint({
          cwd: path.join(repoRoot, def.cwdRel),
          overrideConfigFile: true,
          overrideConfig: mod.default
        })
      };
    } catch (error) {
      loaded = {
        ok: false,
        def,
        error: `Failed to load subproject config ${def.configRef}: ${error instanceof Error ? error.message : String(error)}`
      };
    }
    subprojectEslintCache.set(tool, loaded);
    return loaded;
  };

  // 同一生产目标路径会被多条规则重复登记（如 controller.ts），配置计算结果按路径缓存，
  // 免得检查器一多就把 verify:fixtures 拖过单测子进程的超时线。缓存只在本轮运行内有效。
  const prodConfigCache = new Map();
  const prodIgnoredCache = new Map();
  const fixtureConfigCache = new Map();
  const fixtureIgnoredCache = new Map();
  const cachedCalculateConfig = async (eslint, cache, absPath) => {
    if (!cache.has(absPath)) cache.set(absPath, await eslint.calculateConfigForFile(absPath));
    return cache.get(absPath);
  };
  const cachedIsPathIgnored = async (eslint, cache, absPath) => {
    if (!cache.has(absPath)) cache.set(absPath, await eslint.isPathIgnored(absPath));
    return cache.get(absPath);
  };

  // 夹具逐个 lintFiles 会反复建类型程序；先一次性批量 lint 全部 ESLint 夹具，
  // 逐条核对时取缓存结果。批量失败就退回逐个跑，错误报告口径不变。
  const fixtureLintCache = new Map();
  if (fixtureEslint) {
    const eslintFixturePaths = entries
      .filter(
        (entry) =>
          isPlainObject(entry) &&
          typeof entry.file === 'string' &&
          normalizeToolName(entry.tool) === 'eslint'
      )
      .map((entry) => path.resolve(repoRoot, entry.file))
      .filter((absPath) => fs.existsSync(absPath));
    if (eslintFixturePaths.length > 0) {
      try {
        const batchResults = await fixtureEslint.lintFiles(eslintFixturePaths);
        for (const result of batchResults) {
          if (result?.filePath) fixtureLintCache.set(path.resolve(result.filePath), result);
        }
      } catch {
        fixtureLintCache.clear();
      }
    }
  }

  // 4. 验证正式生产源码路径上的目标范围完整性、默认配置生效状态、选项、类型信息及无副作用内存违规检测（R1 / A / C）
  const inMemoryTsProgramCache = new Map();
  const inMemoryLastTargetCache = new Map();
  if (!skipHandbookCheck && !skipProductionChecks) {
    for (const [ruleId, info] of staticRuleMap.entries()) {
      for (const checker of info.checkers) {
        const normTool = normalizeToolName(checker.tool);
        if (!normTool) continue;
        const targetPaths = Array.isArray(checker.targetPaths) ? checker.targetPaths : [];
        const declaredScopes = Array.isArray(checker.targetScopes) ? checker.targetScopes : [];
        // 切片检查器可以显式排除某个源码类别（如 FE-TS-003 / FE-PERF-003 只开应用源码、
        // 测试块 off），但排除必须在 handbook 里明说，且只能排除 scope 蕴含的类别，
        // 不能既声明又排除、也不能拿排除当借口把没蕴含的类别写进来充数。
        const excludedScopes = Array.isArray(checker.excludedScopes) ? checker.excludedScopes : [];
        const inferredAllScopes = inferRequiredTargetScopes(info.scope, checker, repoRoot);
        for (const excludedScope of excludedScopes) {
          if (declaredScopes.includes(excludedScope)) {
            failures.push(
              `[ProdScope] ${ruleId} checker (${checker.tool}:${checker.ruleKey}) both declares and excludes scope "${excludedScope}"`
            );
          }
          if (!inferredAllScopes.includes(excludedScope)) {
            failures.push(
              `[ProdScope] ${ruleId} checker (${checker.tool}:${checker.ruleKey}) excludes scope "${excludedScope}" that the rule scope does not imply (stale exclusion)`
            );
          }
        }
        const inferredScopes = inferredAllScopes.filter(
          (scopeId) => !excludedScopes.includes(scopeId)
        );

        // C：核对 checker.targetScopes 与规则自身 scope 蕴含的仓库源码范围一致
        for (const inferredScope of inferredScopes) {
          if (!declaredScopes.includes(inferredScope)) {
            const def = SOURCE_SCOPE_DEFINITIONS.get(inferredScope);
            failures.push(
              `[ProdScope] ${ruleId} checker (${checker.tool}:${checker.ruleKey}) must declare required scope "${inferredScope}" (${def?.description ?? inferredScope}) in targetScopes to match rule scope`
            );
          }
        }

        const requiredScopes = [...new Set([...declaredScopes, ...inferredScopes])];
        for (const scopeId of requiredScopes) {
          const def = SOURCE_SCOPE_DEFINITIONS.get(scopeId);
          if (!def) {
            failures.push(
              `[ProdScope] ${ruleId} checker (${checker.tool}:${checker.ruleKey}) references unknown targetScope "${scopeId}"`
            );
            continue;
          }
          const matchingTargets = targetPaths.filter(
            (rel) => typeof rel === 'string' && def.matchesPath(rel.replace(/\\/g, '/'))
          );
          if (matchingTargets.length === 0) {
            failures.push(
              `[ProdScope] ${ruleId} checker (${checker.tool}:${checker.ruleKey}) is missing representative production targetPath(s) for required scope "${scopeId}" (${def.description})`
            );
          }
        }

        if (targetPaths.length === 0) {
          failures.push(
            `[ProdConfig] ${ruleId} checker (${checker.tool}:${checker.ruleKey}) must declare at least one production targetPath`
          );
          continue;
        }

        const expectedSeverity = checker.severity ?? 'error';
        const expectedEslintLevel = expectedSeverity === 'warn' ? 1 : 2;
        const requiredOptions = isPlainObject(checker.requiredOptions)
          ? checker.requiredOptions
          : null;

        for (const targetRel of targetPaths) {
          const targetPosix = targetRel.replace(/\\/g, '/');
          const scopeLabel = resolveTargetScopeLabel(targetPosix);
          const absTarget = path.resolve(repoRoot, targetRel);
          if (!fs.existsSync(absTarget)) {
            failures.push(
              `[ProdConfig] ${ruleId} [scope=${scopeLabel}] production targetPath does not exist: ${targetPosix}`
            );
            continue;
          }

          if (normTool === 'node-script') {
            // 生产目标是仓库根 package.json：对所在目录真跑脚本，须零诊断通过
            const run = runNodeScriptChecker(repoRoot, checker, path.dirname(absTarget));
            if (!run.ok) {
              failures.push(`[ProdConfig] ${ruleId} [scope=${scopeLabel}] ${run.error}`);
              continue;
            }
            if (run.exitCode !== 0 || run.diagnosticCount !== 0) {
              failures.push(
                `[ProdConfig] ${ruleId} [scope=${scopeLabel}] node-script checker "${checker.ruleKey}" failed on production path "${targetPosix}": exit=${run.exitCode}, diagnostics=${run.diagnosticCount}`
              );
            }
            prodReports.push({
              ruleId,
              tool: 'node-script',
              ruleKey: checker.ruleKey,
              scope: scopeLabel,
              targetPath: targetPosix,
              severity: expectedSeverity,
              typeInfoVerified: false,
              probeMatchedCount: run.diagnosticCount
            });
          } else if (normTool === 'eslint') {
            if (!prodEslint) {
              failures.push(
                `[ProdConfig] Missing production ESLint instance for ${targetPosix} [scope=${scopeLabel}]`
              );
              continue;
            }
            const ignored = await cachedIsPathIgnored(prodEslint, prodIgnoredCache, absTarget);
            if (ignored) {
              failures.push(
                `[ProdConfig] ${ruleId} [scope=${scopeLabel}] production path is ignored by default eslint.config.mjs: ${targetPosix}`
              );
              continue;
            }

            const calculated = await cachedCalculateConfig(prodEslint, prodConfigCache, absTarget);
            if (!calculated || !calculated.rules) {
              failures.push(
                `[ProdConfig] ESLint returned no active default config for ${targetPosix} [scope=${scopeLabel}]`
              );
              continue;
            }

            const ruleSetting = calculated.rules[checker.ruleKey];
            const actualSeverity = extractEslintSeverity(ruleSetting);
            if (actualSeverity !== expectedEslintLevel) {
              failures.push(
                `[ProdConfig] ${ruleId} [scope=${scopeLabel}] expected ESLint rule "${checker.ruleKey}" severity ${expectedEslintLevel} (${expectedSeverity}) on production path "${targetPosix}", got ${JSON.stringify(ruleSetting)}`
              );
              continue;
            }

            const parserOpts = calculated.languageOptions?.parserOptions ?? {};
            if (checker.requireTypeInfo) {
              const hasProject = Boolean(parserOpts.project) || Boolean(parserOpts.projectService);
              if (!hasProject) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] type-aware rule "${checker.ruleKey}" is missing TypeScript project/projectService on production path "${targetPosix}"`
                );
                continue;
              }
            }

            if (requiredOptions) {
              const actualOpts = extractEslintRuleOptions(ruleSetting);
              const optCheck = matchesRequiredOptionSubset(actualOpts, requiredOptions);
              if (!optCheck.ok) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] ESLint rule "${checker.ruleKey}" options mismatch on "${targetPosix}": ${optCheck.mismatches.join('; ')}`
                );
                continue;
              }
            }

            // 内存违规探针：零落盘验证默认配置在真实生产路径上确实能触发预期规则诊断（A：CI=true 下通过内存 TS Program 避免回读磁盘）
            const probe = getProductionProbe('eslint', checker.ruleKey);
            let probeMatchedCount = 0;
            if (probe) {
              let probeEslint = prodEslint;
              if (parserOpts.project && !parserOpts.projectService) {
                const built = buildInMemoryProbePrograms(
                  parserOpts,
                  absTarget,
                  probe.code,
                  repoRoot,
                  inMemoryTsProgramCache,
                  inMemoryLastTargetCache
                );
                if (!built.ok) {
                  failures.push(
                    `[ProdConfig] ${ruleId} [scope=${scopeLabel}] ESLint in-memory TypeScript program setup failed on "${targetPosix}": ${built.error}`
                  );
                  continue;
                }
                probeEslint = new ESLint({
                  cwd: repoRoot,
                  overrideConfigFile: true,
                  overrideConfig: [
                    ...resolvedEslintProdConfig,
                    {
                      name: 'lingxiao/in-memory-probe-program',
                      files: [targetPosix],
                      languageOptions: {
                        parserOptions: {
                          programs: built.programs,
                          project: false
                        }
                      }
                    }
                  ]
                });
              }

              let probeResults;
              try {
                probeResults = await probeEslint.lintText(probe.code, { filePath: absTarget });
              } catch (error) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] ESLint production probe failed on "${targetPosix}": ${error instanceof Error ? error.message : String(error)}`
                );
                continue;
              }
              const probeMessages = probeResults[0]?.messages ?? [];
              const probeFatals = probeMessages.filter(
                (m) => m.fatal === true || m.ruleId === null
              );
              if (probeFatals.length > 0) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] ESLint production probe parse/config error on "${targetPosix}": ${probeFatals.map((m) => m.message).join('; ')}`
                );
                continue;
              }
              const matched = probeMessages.filter(
                (m) => m.ruleId === checker.ruleKey && m.severity === expectedEslintLevel
              );
              probeMatchedCount = matched.length;
              if (matched.length !== probe.expectedCount) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] ESLint production probe on "${targetPosix}" expected ${probe.expectedCount} diagnostic(s) for "${checker.ruleKey}", got ${matched.length}`
                );
                continue;
              }
              if (Array.isArray(probe.expectedLines)) {
                const actualLines = matched.map((m) => m.line).sort((a, b) => a - b);
                const expectedLines = [...probe.expectedLines].sort((a, b) => a - b);
                if (actualLines.join(',') !== expectedLines.join(',')) {
                  failures.push(
                    `[ProdConfig] ${ruleId} [scope=${scopeLabel}] ESLint production probe on "${targetPosix}" matched unexpected line(s) [${actualLines.join(', ')}] (expected [${expectedLines.join(', ')}])`
                  );
                  continue;
                }
              }
            }

            prodReports.push({
              ruleId,
              tool: 'eslint',
              ruleKey: checker.ruleKey,
              scope: scopeLabel,
              targetPath: targetPosix,
              severity: actualSeverity,
              typeInfoVerified: Boolean(checker.requireTypeInfo),
              probeMatchedCount
            });
          } else if (SUBPROJECT_CHECKERS.has(normTool)) {
            // 子项目生产路径：用子项目自己的配置核对严重度与选项（无内存探针，夹具真跑在第 5 步）
            const loaded = await loadSubprojectEslint(normTool);
            if (!loaded.ok) {
              failures.push(`[ProdConfig] ${ruleId} [scope=${scopeLabel}] ${loaded.error}`);
              continue;
            }
            const subEslint = loaded.eslint;
            if (await subEslint.isPathIgnored(absTarget)) {
              failures.push(
                `[ProdConfig] ${ruleId} [scope=${scopeLabel}] production path is ignored by ${loaded.def.configRef}: ${targetPosix}`
              );
              continue;
            }
            const calculated = await subEslint.calculateConfigForFile(absTarget);
            const ruleSetting = calculated?.rules?.[checker.ruleKey];
            const actualSeverity = extractEslintSeverity(ruleSetting);
            if (actualSeverity !== expectedEslintLevel) {
              failures.push(
                `[ProdConfig] ${ruleId} [scope=${scopeLabel}] expected ESLint rule "${checker.ruleKey}" severity ${expectedEslintLevel} (${expectedSeverity}) on production path "${targetPosix}", got ${JSON.stringify(ruleSetting)}`
              );
              continue;
            }
            if (requiredOptions) {
              const optCheck = matchesRequiredOptionSubset(
                extractEslintRuleOptions(ruleSetting),
                requiredOptions
              );
              if (!optCheck.ok) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] ESLint rule "${checker.ruleKey}" options mismatch on "${targetPosix}": ${optCheck.mismatches.join('; ')}`
                );
                continue;
              }
            }
            prodReports.push({
              ruleId,
              tool: normTool,
              ruleKey: checker.ruleKey,
              scope: scopeLabel,
              targetPath: targetPosix,
              severity: actualSeverity,
              typeInfoVerified: false,
              probeMatchedCount: 0
            });
          } else if (normTool === 'stylelint') {
            const resolved = await stylelint.resolveConfig(absTarget, {
              config: resolvedStylelintProdConfig,
              configBasedir: repoRoot
            });
            if (!resolved || !resolved.rules) {
              failures.push(
                `[ProdConfig] Stylelint returned no active default config for ${targetPosix} [scope=${scopeLabel}]`
              );
              continue;
            }
            const ruleSetting = resolved.rules[checker.ruleKey];
            if (!isStylelintRuleEnabled(ruleSetting)) {
              failures.push(
                `[ProdConfig] ${ruleId} [scope=${scopeLabel}] expected Stylelint rule "${checker.ruleKey}" enabled on production path "${targetPosix}", got ${JSON.stringify(ruleSetting)}`
              );
              continue;
            }
            const actualSeverity = extractStylelintSeverity(ruleSetting);
            // handbook 登记口径 warn/error，stylelint 诊断口径 warning/error，两边在此对齐
            const expectedStylelintSeverity = expectedSeverity === 'warn' ? 'warning' : 'error';
            if (actualSeverity !== expectedStylelintSeverity) {
              failures.push(
                `[ProdConfig] ${ruleId} [scope=${scopeLabel}] expected Stylelint rule "${checker.ruleKey}" severity "${expectedStylelintSeverity}" on "${targetPosix}", got "${actualSeverity}"`
              );
              continue;
            }
            if (requiredOptions) {
              const secondary = extractStylelintSecondaryOptions(ruleSetting);
              const optCheck = matchesRequiredOptionSubset(secondary, requiredOptions);
              if (!optCheck.ok) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] Stylelint rule "${checker.ruleKey}" options mismatch on "${targetPosix}": ${optCheck.mismatches.join('; ')}`
                );
                continue;
              }
            }

            const probe = getProductionProbe('stylelint', checker.ruleKey);
            let probeMatchedCount = 0;
            if (probe) {
              let probeOutput;
              try {
                probeOutput = await stylelint.lint({
                  code: probe.code,
                  codeFilename: absTarget,
                  cwd: repoRoot,
                  config: resolvedStylelintProdConfig,
                  configBasedir: repoRoot
                });
              } catch (error) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] Stylelint production probe failed on "${targetPosix}": ${error instanceof Error ? error.message : String(error)}`
                );
                continue;
              }
              const res = probeOutput.results?.[0];
              if (!res) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] Stylelint production probe returned no result on "${targetPosix}"`
                );
                continue;
              }
              if (res.ignored) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] production path is ignored by default stylelint.config.mjs: ${targetPosix}`
                );
                continue;
              }
              if (
                (res.parseErrors?.length ?? 0) > 0 ||
                (res.invalidOptionWarnings?.length ?? 0) > 0
              ) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] Stylelint production probe reported parse/invalid-option errors on "${targetPosix}"`
                );
                continue;
              }
              const matched = (res.warnings ?? []).filter(
                (w) => w.rule === checker.ruleKey && w.severity === expectedStylelintSeverity
              );
              probeMatchedCount = matched.length;
              if (matched.length !== probe.expectedCount) {
                failures.push(
                  `[ProdConfig] ${ruleId} [scope=${scopeLabel}] Stylelint production probe on "${targetPosix}" expected ${probe.expectedCount} diagnostic(s) for "${checker.ruleKey}", got ${matched.length}`
                );
                continue;
              }
              if (Array.isArray(probe.expectedLines)) {
                const actualLines = matched.map((w) => w.line).sort((a, b) => a - b);
                const expectedLines = [...probe.expectedLines].sort((a, b) => a - b);
                if (actualLines.join(',') !== expectedLines.join(',')) {
                  failures.push(
                    `[ProdConfig] ${ruleId} [scope=${scopeLabel}] Stylelint production probe on "${targetPosix}" matched unexpected line(s) [${actualLines.join(', ')}] (expected [${expectedLines.join(', ')}])`
                  );
                  continue;
                }
              }
            }

            prodReports.push({
              ruleId,
              tool: 'stylelint',
              ruleKey: checker.ruleKey,
              scope: scopeLabel,
              targetPath: targetPosix,
              severity: actualSeverity,
              typeInfoVerified: false,
              probeMatchedCount
            });
          }
        }
      }
    }
  }

  // 4.5 核对默认 stylelint.config.mjs 下全部 fixtures/lint/compliant/**/*.css 未被忽略且零诊断（B）
  const defaultCompliantCssReports = [];
  if (!skipProductionChecks && needsStylelint && resolvedStylelintProdConfig) {
    const compliantCssDir = path.join(repoRoot, 'fixtures/lint/compliant');
    const compliantCssFiles = findMatchingFiles(compliantCssDir, repoRoot, (rel) =>
      rel.endsWith('.css')
    );
    if (compliantCssFiles.length === 0) {
      failures.push(
        '[DefaultStylelint] No compliant CSS fixtures found under fixtures/lint/compliant/**/*.css'
      );
    }
    for (const relCss of compliantCssFiles) {
      const absCss = path.resolve(repoRoot, relCss);
      let defaultCssOut;
      try {
        defaultCssOut = await stylelint.lint({
          files: [absCss],
          cwd: repoRoot,
          config: resolvedStylelintProdConfig,
          configBasedir: repoRoot,
          allowEmptyInput: false
        });
      } catch (error) {
        failures.push(
          `[DefaultStylelint] Default stylelint.config.mjs execution failed for compliant CSS "${relCss}": ${error instanceof Error ? error.message : String(error)}`
        );
        continue;
      }

      if (!defaultCssOut.results || defaultCssOut.results.length !== 1) {
        failures.push(
          `[DefaultStylelint] Default stylelint.config.mjs returned ${defaultCssOut.results?.length ?? 0} result(s) for compliant CSS "${relCss}" (expected 1)`
        );
        continue;
      }

      const defaultRes = defaultCssOut.results[0];
      if (defaultRes.ignored === true) {
        failures.push(
          `[DefaultStylelint] Compliant CSS fixture is ignored by default stylelint.config.mjs: ${relCss}`
        );
        continue;
      }
      if ((defaultRes.parseErrors?.length ?? 0) > 0) {
        failures.push(
          `[DefaultStylelint] Default stylelint.config.mjs reported parse error(s) in compliant CSS "${relCss}"`
        );
        continue;
      }
      if ((defaultRes.invalidOptionWarnings?.length ?? 0) > 0) {
        failures.push(
          `[DefaultStylelint] Default stylelint.config.mjs reported invalid option warning(s) for compliant CSS "${relCss}"`
        );
        continue;
      }
      const defaultWarnings = defaultRes.warnings ?? [];
      if (defaultWarnings.length > 0) {
        failures.push(
          `[DefaultStylelint] Default stylelint.config.mjs reported unexpected diagnostic(s) in compliant CSS "${relCss}": ${defaultWarnings.map((w) => `${w.rule}@L${w.line}`).join(', ')}`
        );
        continue;
      }

      defaultCompliantCssReports.push({
        file: relCss,
        ignored: false,
        warningCount: 0
      });
    }
  }

  // 5. 逐条验证正反例夹具的精确配置命中、规则选项、严重程度、命中次数与零额外诊断
  for (const entry of entries) {
    if (!isPlainObject(entry) || typeof entry.id !== 'string' || typeof entry.file !== 'string') {
      continue;
    }

    const absPath = path.resolve(repoRoot, entry.file);
    if (!fs.existsSync(absPath)) {
      failures.push(`[${entry.id}] Fixture file does not exist: ${entry.file}`);
      continue;
    }

    const matchedChecker = matchedCheckerByEntryId.get(entry.id) ?? null;
    const requiredOptions =
      matchedChecker && isPlainObject(matchedChecker.requiredOptions)
        ? matchedChecker.requiredOptions
        : null;
    const normTool = normalizeToolName(entry.tool);

    if (normTool === 'node-script') {
      // 夹具是目录：里面的 *.fixture 物化成真实文件名到临时目录再真跑脚本，
      // 免得嵌套 package.json 干扰仓内工具。诊断行数与退出码都要和登记对上。
      if (!matchedChecker) {
        failures.push(`[${entry.id}] node-script fixture has no matching checker declaration`);
        continue;
      }
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lingxiao-fixture-'));
      try {
        for (const name of fs.readdirSync(absPath)) {
          fs.copyFileSync(
            path.join(absPath, name),
            path.join(tmpDir, name.replace(/\.fixture$/, ''))
          );
        }
        const run = runNodeScriptChecker(repoRoot, matchedChecker, tmpDir);
        if (!run.ok) {
          failures.push(`[${entry.id}] ${run.error}`);
          continue;
        }
        const expectOk = entry.expectation === 'compliant';
        if (expectOk && run.exitCode !== 0) {
          failures.push(
            `[${entry.id}] Compliant node-script fixture must exit 0, got exit=${run.exitCode}: ${run.stderr.trim()}`
          );
        }
        if (!expectOk && run.exitCode === 0) {
          failures.push(
            `[${entry.id}] Violation node-script fixture must exit non-zero, got exit=0`
          );
        }
        if (run.diagnosticCount !== entry.expectedCount) {
          failures.push(
            `[${entry.id}] Expected ${entry.expectedCount} diagnostic(s) of "${entry.expectedRule}" in ${entry.file}, got ${run.diagnosticCount}`
          );
        }
        reports.push({
          id: entry.id,
          ruleId: entry.ruleId,
          tool: 'node-script',
          file: entry.file,
          expectation: entry.expectation,
          expectedRule: entry.expectedRule,
          expectedCount: entry.expectedCount,
          actualCount: run.diagnosticCount,
          extraCount: 0,
          configVerified: true,
          typeInfoVerified: false
        });
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    } else if (normTool === 'eslint') {
      if (!fixtureEslint) {
        failures.push(`[${entry.id}] ESLint instance unavailable`);
        continue;
      }

      // 核对默认生产配置中的合规/违规夹具忽略边界
      if (!skipProductionChecks && prodEslint) {
        const ignoredInDefault = await cachedIsPathIgnored(prodEslint, prodIgnoredCache, absPath);
        if (entry.expectation === 'compliant' && ignoredInDefault) {
          failures.push(
            `[${entry.id}] Compliant fixture is unexpectedly ignored by default eslint.config.mjs: ${entry.file}`
          );
        }
        if (entry.expectation === 'violation' && !ignoredInDefault) {
          failures.push(
            `[${entry.id}] Intentional violation fixture must be excluded from default eslint.config.mjs (run via includeViolations: true): ${entry.file}`
          );
        }
      }

      const ignored = await cachedIsPathIgnored(fixtureEslint, fixtureIgnoredCache, absPath);
      if (ignored) {
        failures.push(`[${entry.id}] File is ignored by ESLint config: ${entry.file}`);
        continue;
      }

      const calculated = await cachedCalculateConfig(fixtureEslint, fixtureConfigCache, absPath);
      if (!calculated || !calculated.rules) {
        failures.push(
          `[${entry.id}] ESLint calculateConfigForFile returned no active config for ${entry.file}`
        );
        continue;
      }

      const ruleSetting = calculated.rules[entry.expectedRule];
      const expectedEslintSeverity = matchedChecker?.severity === 'warn' ? 1 : 2;
      const expectedSeverityLabel = expectedEslintSeverity === 1 ? 'warn' : 'error';
      const severity = extractEslintSeverity(ruleSetting);
      if (severity !== expectedEslintSeverity) {
        failures.push(
          `[${entry.id}] Expected ESLint rule "${entry.expectedRule}" to be configured as ${expectedSeverityLabel} (${expectedEslintSeverity}) on ${entry.file}, got ${JSON.stringify(ruleSetting)}`
        );
        continue;
      }

      if (entry.requireTypeInfo) {
        const parserOpts = calculated.languageOptions?.parserOptions ?? {};
        const hasProject = Boolean(parserOpts.project) || Boolean(parserOpts.projectService);
        if (!hasProject) {
          failures.push(
            `[${entry.id}] Type-aware ESLint rule "${entry.expectedRule}" is missing TypeScript project/projectService type info on ${entry.file}`
          );
          continue;
        }
      }

      const expectedEslintOpts =
        requiredOptions ??
        (entry.expectedRule === '@typescript-eslint/no-floating-promises'
          ? { ignoreVoid: false }
          : null);
      if (expectedEslintOpts) {
        const actualOpts = extractEslintRuleOptions(ruleSetting);
        const optCheck = matchesRequiredOptionSubset(actualOpts, expectedEslintOpts);
        if (!optCheck.ok) {
          failures.push(
            `[${entry.id}] ESLint rule "${entry.expectedRule}" options mismatch on ${entry.file}: ${optCheck.mismatches.join('; ')}`
          );
          continue;
        }
      }

      let lintResults;
      try {
        const cachedResult = fixtureLintCache.get(absPath);
        lintResults = cachedResult ? [cachedResult] : await fixtureEslint.lintFiles([absPath]);
      } catch (error) {
        failures.push(
          `[${entry.id}] ESLint execution failed for ${entry.file}: ${error instanceof Error ? error.message : String(error)}`
        );
        continue;
      }

      if (lintResults.length !== 1) {
        failures.push(
          `[${entry.id}] Expected 1 ESLint result for ${entry.file}, got ${lintResults.length}`
        );
        continue;
      }

      const result = lintResults[0];
      const messages = result.messages ?? [];
      const fatalMessages = messages.filter((m) => m.fatal === true || m.ruleId === null);
      if (fatalMessages.length > 0) {
        failures.push(
          `[${entry.id}] ESLint reported syntax/parse/config error in ${entry.file}: ${fatalMessages.map((m) => m.message).join('; ')}`
        );
        continue;
      }

      const unexpectedMessages = messages.filter((m) => m.ruleId !== entry.expectedRule);
      if (unexpectedMessages.length > 0) {
        failures.push(
          `[${entry.id}] Unexpected extra ESLint diagnostic(s) in ${entry.file}: ${unexpectedMessages.map((m) => `${m.ruleId}@L${m.line}`).join(', ')}`
        );
      }

      const matched = messages.filter((m) => m.ruleId === entry.expectedRule);
      const wrongSeverity = matched.filter((m) => m.severity !== expectedEslintSeverity);
      if (wrongSeverity.length > 0) {
        failures.push(
          `[${entry.id}] Matched ESLint diagnostic(s) in ${entry.file} did not have ${expectedSeverityLabel} severity (${expectedEslintSeverity})`
        );
      }

      if (matched.length !== entry.expectedCount) {
        failures.push(
          `[${entry.id}] Expected ${entry.expectedCount} diagnostic(s) of "${entry.expectedRule}" in ${entry.file}, got ${matched.length}`
        );
      }

      reports.push({
        id: entry.id,
        ruleId: entry.ruleId,
        tool: 'eslint',
        file: entry.file,
        expectation: entry.expectation,
        expectedRule: entry.expectedRule,
        expectedCount: entry.expectedCount,
        actualCount: matched.length,
        extraCount: unexpectedMessages.length,
        configVerified: true,
        typeInfoVerified: Boolean(entry.requireTypeInfo)
      });
    } else if (SUBPROJECT_CHECKERS.has(normTool)) {
      // 子项目夹具：内容以子项目 src 下虚拟路径喂给子项目 ESLint（lintText 不落盘），
      // 解析器、files 模式与插件版本与子项目生产配置一致；根仓忽略边界不适用于此类夹具。
      const loaded = await loadSubprojectEslint(normTool);
      if (!loaded.ok) {
        failures.push(`[${entry.id}] ${loaded.error}`);
        continue;
      }
      const virtualAbs = path.join(repoRoot, loaded.def.virtualFixtureRel);
      if (await loaded.eslint.isPathIgnored(virtualAbs)) {
        failures.push(
          `[${entry.id}] Virtual fixture path is ignored by ${loaded.def.configRef}: ${loaded.def.virtualFixtureRel}`
        );
        continue;
      }
      const calculated = await loaded.eslint.calculateConfigForFile(virtualAbs);
      const ruleSetting = calculated?.rules?.[entry.expectedRule];
      const expectedEslintSeverity = matchedChecker?.severity === 'warn' ? 1 : 2;
      const expectedSeverityLabel = expectedEslintSeverity === 1 ? 'warn' : 'error';
      if (extractEslintSeverity(ruleSetting) !== expectedEslintSeverity) {
        failures.push(
          `[${entry.id}] Expected ESLint rule "${entry.expectedRule}" to be configured as ${expectedSeverityLabel} (${expectedEslintSeverity}) on ${entry.file}, got ${JSON.stringify(ruleSetting)}`
        );
        continue;
      }
      if (requiredOptions) {
        const optCheck = matchesRequiredOptionSubset(
          extractEslintRuleOptions(ruleSetting),
          requiredOptions
        );
        if (!optCheck.ok) {
          failures.push(
            `[${entry.id}] ESLint rule "${entry.expectedRule}" options mismatch on ${entry.file}: ${optCheck.mismatches.join('; ')}`
          );
          continue;
        }
      }
      let lintResults;
      try {
        lintResults = await loaded.eslint.lintText(fs.readFileSync(absPath, 'utf8'), {
          filePath: virtualAbs
        });
      } catch (error) {
        failures.push(
          `[${entry.id}] ESLint execution failed for ${entry.file}: ${error instanceof Error ? error.message : String(error)}`
        );
        continue;
      }
      const result = lintResults[0];
      const messages = result?.messages ?? [];
      const fatalMessages = messages.filter((m) => m.fatal === true || m.ruleId === null);
      if (fatalMessages.length > 0) {
        failures.push(
          `[${entry.id}] ESLint reported syntax/parse/config error in ${entry.file}: ${fatalMessages.map((m) => m.message).join('; ')}`
        );
        continue;
      }
      const unexpectedMessages = messages.filter((m) => m.ruleId !== entry.expectedRule);
      if (unexpectedMessages.length > 0) {
        failures.push(
          `[${entry.id}] Unexpected extra ESLint diagnostic(s) in ${entry.file}: ${unexpectedMessages.map((m) => `${m.ruleId}@L${m.line}`).join(', ')}`
        );
      }
      const matched = messages.filter((m) => m.ruleId === entry.expectedRule);
      if (matched.some((m) => m.severity !== expectedEslintSeverity)) {
        failures.push(
          `[${entry.id}] Matched ESLint diagnostic(s) in ${entry.file} did not have ${expectedSeverityLabel} severity (${expectedEslintSeverity})`
        );
      }
      if (matched.length !== entry.expectedCount) {
        failures.push(
          `[${entry.id}] Expected ${entry.expectedCount} diagnostic(s) of "${entry.expectedRule}" in ${entry.file}, got ${matched.length}`
        );
      }
      reports.push({
        id: entry.id,
        ruleId: entry.ruleId,
        tool: normTool,
        file: entry.file,
        expectation: entry.expectation,
        expectedRule: entry.expectedRule,
        expectedCount: entry.expectedCount,
        actualCount: matched.length,
        extraCount: unexpectedMessages.length,
        configVerified: true,
        typeInfoVerified: false
      });
    } else if (normTool === 'stylelint') {
      // B：核对默认 stylelint.config.mjs 中的合规/违规 CSS 夹具忽略边界
      if (!skipProductionChecks && resolvedStylelintProdConfig) {
        let defaultEntryOut;
        try {
          defaultEntryOut = await stylelint.lint({
            files: [absPath],
            cwd: repoRoot,
            config: resolvedStylelintProdConfig,
            configBasedir: repoRoot,
            allowEmptyInput: false
          });
        } catch (error) {
          failures.push(
            `[${entry.id}] Default stylelint.config.mjs execution failed for ${entry.file}: ${error instanceof Error ? error.message : String(error)}`
          );
          continue;
        }
        if (!defaultEntryOut.results || defaultEntryOut.results.length !== 1) {
          failures.push(
            `[${entry.id}] Default stylelint.config.mjs returned ${defaultEntryOut.results?.length ?? 0} result(s) for ${entry.file} (expected 1)`
          );
          continue;
        }
        const defaultEntryRes = defaultEntryOut.results[0];
        if (entry.expectation === 'compliant' && defaultEntryRes.ignored === true) {
          failures.push(
            `[${entry.id}] Compliant CSS fixture is unexpectedly ignored by default stylelint.config.mjs: ${entry.file}`
          );
        }
        if (entry.expectation === 'violation' && defaultEntryRes.ignored !== true) {
          failures.push(
            `[${entry.id}] Intentional violation CSS fixture must be excluded from default stylelint.config.mjs (run via includeViolations: true): ${entry.file}`
          );
        }
      }

      const resolved = await stylelint.resolveConfig(absPath, {
        config: resolvedStylelintFixtureConfig,
        configBasedir: repoRoot
      });

      if (!resolved || !resolved.rules) {
        failures.push(
          `[${entry.id}] Stylelint resolveConfig returned no active config for ${entry.file}`
        );
        continue;
      }

      const ruleSetting = resolved.rules[entry.expectedRule];
      if (!isStylelintRuleEnabled(ruleSetting)) {
        failures.push(
          `[${entry.id}] Expected Stylelint rule "${entry.expectedRule}" to be enabled on ${entry.file}, got ${JSON.stringify(ruleSetting)}`
        );
        continue;
      }

      const configuredSeverity = extractStylelintSeverity(ruleSetting);
      const expectedStylelintSeverity = matchedChecker?.severity === 'warn' ? 'warning' : 'error';
      if (configuredSeverity !== expectedStylelintSeverity) {
        failures.push(
          `[${entry.id}] Expected Stylelint rule "${entry.expectedRule}" severity "${expectedStylelintSeverity}" on ${entry.file}, got "${configuredSeverity}"`
        );
        continue;
      }

      if (requiredOptions) {
        const secondary = extractStylelintSecondaryOptions(ruleSetting);
        const optCheck = matchesRequiredOptionSubset(secondary, requiredOptions);
        if (!optCheck.ok) {
          failures.push(
            `[${entry.id}] Stylelint rule "${entry.expectedRule}" options mismatch on ${entry.file}: ${optCheck.mismatches.join('; ')}`
          );
          continue;
        }
      }

      let lintOutput;
      try {
        lintOutput = await stylelint.lint({
          files: [absPath],
          cwd: repoRoot,
          config: resolvedStylelintFixtureConfig,
          configBasedir: repoRoot,
          allowEmptyInput: false
        });
      } catch (error) {
        failures.push(
          `[${entry.id}] Stylelint execution failed for ${entry.file}: ${error instanceof Error ? error.message : String(error)}`
        );
        continue;
      }

      if (!lintOutput.results || lintOutput.results.length !== 1) {
        failures.push(
          `[${entry.id}] Expected 1 Stylelint result for ${entry.file}, got ${lintOutput.results?.length ?? 0}`
        );
        continue;
      }

      const result = lintOutput.results[0];
      if (result.ignored) {
        failures.push(`[${entry.id}] File is ignored by Stylelint config: ${entry.file}`);
        continue;
      }

      if (result.parseErrors && result.parseErrors.length > 0) {
        failures.push(
          `[${entry.id}] Stylelint reported parse error(s) in ${entry.file}: ${result.parseErrors.map((e) => e.text ?? String(e)).join('; ')}`
        );
        continue;
      }

      if (result.invalidOptionWarnings && result.invalidOptionWarnings.length > 0) {
        failures.push(
          `[${entry.id}] Stylelint reported invalid option warning(s) in ${entry.file}: ${result.invalidOptionWarnings.map((w) => w.text).join('; ')}`
        );
        continue;
      }

      const warnings = result.warnings ?? [];
      const unexpectedWarnings = warnings.filter((w) => w.rule !== entry.expectedRule);
      if (unexpectedWarnings.length > 0) {
        failures.push(
          `[${entry.id}] Unexpected extra Stylelint diagnostic(s) in ${entry.file}: ${unexpectedWarnings.map((w) => `${w.rule}@L${w.line}`).join(', ')}`
        );
      }

      const matched = warnings.filter((w) => w.rule === entry.expectedRule);
      const wrongSeverity = matched.filter((w) => w.severity !== expectedStylelintSeverity);
      if (wrongSeverity.length > 0) {
        failures.push(
          `[${entry.id}] Matched Stylelint diagnostic(s) in ${entry.file} did not have severity "${expectedStylelintSeverity}"`
        );
      }

      if (matched.length !== entry.expectedCount) {
        failures.push(
          `[${entry.id}] Expected ${entry.expectedCount} diagnostic(s) of "${entry.expectedRule}" in ${entry.file}, got ${matched.length}`
        );
      }

      reports.push({
        id: entry.id,
        ruleId: entry.ruleId,
        tool: 'stylelint',
        file: entry.file,
        expectation: entry.expectation,
        expectedRule: entry.expectedRule,
        expectedCount: entry.expectedCount,
        actualCount: matched.length,
        extraCount: unexpectedWarnings.length,
        configVerified: true,
        typeInfoVerified: false
      });
    }
  }

  return {
    passed: failures.length === 0,
    failures,
    reports,
    prodReports,
    defaultCompliantCssReports
  };
}
