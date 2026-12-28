import { FORMAL_PACKAGE_DIRS } from './package-dirs.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { buildExpectedArtifacts, checkGeneratedArtifacts } from './generator-core.mjs';
import { isFenceClose, parseFenceOpen, readJsonFile } from './handbook-loader.mjs';
import { validateHandbook } from './rule-validator.mjs';

const BINARY_EXTS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.zip',
  '.gz',
  '.br',
  '.pdf',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.mp4'
]);
const CRLF_EXTS = new Set(['.bat', '.cmd']);
const IGNORED_WALK_DIRS = new Set(['.git', 'node_modules']);
const IGNORED_WALK_REL_DIRS = new Set([
  '.idea',
  '.vscode',
  '.cache',
  '.codex/tmp',
  'target',
  'dist',
  'coverage',
  'test-results',
  'playwright-report',
  'blob-report',
  '.playwright',
  'site/.vitepress/cache',
  'site/.vitepress/dist',
  'examples/react-next/.next',
  'examples/vue-nuxt/.nuxt',
  'examples/vue-nuxt/.output',
  'examples/vue-nuxt/.nitro',
  'examples/angular/.angular',
  'examples/angular/out-tsc',
  'examples/angular/dist',
  'examples/svelte-kit/.svelte-kit',
  'examples/svelte-kit/build'
]);
const IGNORED_WALK_REL_FILES = new Set([
  'examples/react-next/next-env.d.ts',
  'examples/angular/public/rules-index.json'
]);

export const FORMAL_AI_TEMPLATES = [
  'ai/README.md',
  'ai/AGENTS.md',
  'ai/AGENTS.en.md',
  'ai/CLAUDE.md',
  'ai/.cursor/rules/lingxiao-frontend.mdc',
  'ai/.cursor/rules/lingxiao-frontend.en.mdc',
  'ai/.github/copilot-instructions.md',
  'ai/.junie/guidelines.md'
];

export const FORMAL_AI_RULE_TEMPLATES = FORMAL_AI_TEMPLATES.filter((p) => p !== 'ai/README.md');

// 退役清单按文件核对。工作树允许尚未暂存的删除，任何恢复都需重新评估交付范围。
const retiredFiles = new Set([
  'site/editors.md',
  'editors/README.md',
  'editors/vscode/README.md',
  'editors/vscode/extensions.json',
  'editors/vscode/extensions.frameworks.json',
  'editors/vscode/settings.json',
  'editors/webstorm/README.md',
  'editors/webstorm/idea-templates/eslint.xml',
  'editors/webstorm/idea-templates/stylelint.xml',
  'editors/webstorm/idea-templates/prettier.xml',
  'editors/webstorm/idea-templates/codeStyleConfig.xml'
]);

export const REQUIRED_FORMAL_DELIVERABLES = [
  'LICENSE',
  'README.md',
  'README_EN.md',
  'CHANGELOG.md',
  'AGENTS.md',
  'CONTRIBUTING.md',
  '.gitignore',
  '.github/workflows/verify.yml',
  '.github/PULL_REQUEST_TEMPLATE.md',
  '.github/ISSUE_TEMPLATE/rule-proposal.md',
  '.github/ISSUE_TEMPLATE/tooling-bug.md',
  'docs/architecture-and-decisions.md',
  'docs/framework-compatibility.md',
  'docs/reading-and-adoption.md',
  'downstream/README.md',
  'downstream/eslint.config.mjs',
  'downstream/eslint-rules/no-anonymous-longlived-listener.mjs',
  'downstream/eslint-rules/no-blank-without-rel.mjs',
  'downstream/eslint-rules/no-index-key.mjs',
  'downstream/check-engines-lockfile.mjs',
  'downstream/prettier.config.mjs',
  'downstream/stylelint.config.mjs',
  'downstream/tsconfig.base.json',
  'docs/release-checklist.md',
  'docs/roadmap.md',
  'docs/rule-authoring-and-governance.md',
  'docs/tooling-and-coverage.md',
  'skills/modern-frontend-guidelines/SKILL.md',
  'skills/modern-frontend-guidelines/workflows.md',
  'skills/modern-frontend-guidelines/agents/openai.yaml',
  'skills/modern-frontend-guidelines/scripts/lookup.mjs',
  '现代前端开发手册（凌霄版）.md',
  'generated/rules.json',
  'generated/rule-reference.en.md',
  'generated/gate-matrix.md',
  'generated/explorer/index.json',
  ...FORMAL_AI_TEMPLATES,
  'site/scenarios.md',
  'site/en/scenarios.md',
  'site/ai-and-skills.md',
  'site/en/ai.md',
  'scripts/export-pdf.mjs',
  'docs/print.md',
  ...FORMAL_PACKAGE_DIRS.flatMap((dir) =>
    dir === '.'
      ? ['package.json', 'package-lock.json']
      : [`${dir}/package.json`, `${dir}/package-lock.json`]
  )
];

const LEVEL_ZH_TO_EN = new Map([
  ['强制', 'Mandatory'],
  ['推荐', 'Recommended'],
  ['参考', 'Reference']
]);

function walkManagedFiles(dir, rootDir) {
  const results = [];
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const absPath = path.join(dir, entry.name);
    const relPath = path.relative(rootDir, absPath).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (IGNORED_WALK_DIRS.has(entry.name) || IGNORED_WALK_REL_DIRS.has(relPath)) continue;
      results.push(...walkManagedFiles(absPath, rootDir));
    } else if (entry.isFile()) {
      if (IGNORED_WALK_REL_FILES.has(relPath) || isLocalFile(entry.name)) {
        continue;
      }
      results.push(relPath);
    }
  }
  return results;
}

function isLocalFile(name) {
  return (
    /^(?:\.env(?:\..*)?|\.npmrc|\.git|\.DS_Store|Thumbs\.db)$|\.(?:tsbuildinfo|log|pem|key|p12|pfx)$/i.test(
      name
    ) && !/^\.env\.(?:example|sample|template)$/.test(name)
  );
}

export function listVisibleFiles(rootDir) {
  const disk = walkManagedFiles(rootDir, rootDir);
  if (!fs.lstatSync(path.join(rootDir, '.git'), { throwIfNoEntry: false })) {
    return { usedGit: false, files: disk, disk };
  }
  const out = execFileSync(
    'git',
    ['ls-files', '-z', '-t', '--cached', '--others', '--exclude-standard'],
    {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }
  );
  // -t prefixes each NUL-terminated path with a status and a space. Only '?' is untracked.
  const entries = out.split('\0').filter(Boolean);
  const tracked = entries.filter((entry) => entry[0] !== '?').map((entry) => entry.slice(2));
  return { usedGit: true, files: entries.map((entry) => entry.slice(2)), disk, tracked };
}

// The disk inventory must not depend on Git ignore rules, even for newly added files.
export function inspectDelivery(rootDir, fail) {
  let inventory;
  try {
    inventory = listVisibleFiles(rootDir);
  } catch (error) {
    fail(
      `[Git] Cannot inspect delivery files (git ls-files / disk, ${error.status ?? error.code ?? 'unknown error'}). No archive fallback.`
    );
    return null;
  }
  const { usedGit, files, disk } = inventory;
  const visibleSet = new Set(files);
  if (usedGit) {
    for (const rel of disk) {
      if (!visibleSet.has(rel))
        fail(`[Git] Formal deliverable "${rel}" is ignored by Git (check .gitignore)`);
    }
  }
  for (const rel of REQUIRED_FORMAL_DELIVERABLES) {
    if (!fs.statSync(path.join(rootDir, rel), { throwIfNoEntry: false })?.isFile())
      fail(`[Deliverable] Missing required file: ${rel}`);
  }
  for (const rel of retiredFiles) {
    if (fs.existsSync(path.join(rootDir, rel))) fail(`[Deliverable] Retired file present: ${rel}`);
  }
  const checked = new Set(disk);
  for (const rel of inventory.tracked ?? []) {
    if (retiredFiles.has(rel)) continue;
    if (!fs.existsSync(path.join(rootDir, rel)))
      fail(`[Git] Tracked file missing from disk: ${rel}`);
    if (!isLocalFile(path.basename(rel))) checked.add(rel);
  }
  return { usedGit, visibleSet, files: [...checked] };
}

// These are current claims only. Historical roadmap/changelog entries remain snapshots.
export function validateSourceClaims(rootDir, sources, fail) {
  const total = sources.length;
  const external = sources.filter((src) => src.type !== 'LX');
  const lx = total - external.length;
  const verified = external.filter((src) => src.verificationStatus === 'verified').length;
  const zh = `${total} 条来源登记（外部 ${external.length} 条，已核验 ${verified} 条，内部 LX ${lx} 条）`;
  const en = `${total} registered sources (${external.length} external, ${verified} verified, ${lx} internal LX)`;
  for (const [rel, claim, count] of [
    ['README.md', zh, 2],
    ['README_EN.md', en, 1],
    ['docs/roadmap.md', zh, 1],
    ['site/index.md', zh, 1],
    ['site/en/index.md', en, 1]
  ]) {
    const file = path.join(rootDir, rel);
    const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const current = rel === 'docs/roadmap.md' ? text.split(/^## /m)[0] : text;
    const matches = current.match(/条来源登记|registered sources/g) ?? [];
    const expected = current.match(new RegExp(`(?<![0-9])${RegExp.escape(claim)}`, 'g')) ?? [];
    if (matches.length !== count || expected.length !== count) {
      fail(`[Stats] ${rel} must contain ${count} current source claim(s): ${claim}`);
    }
  }
}

function stripFencedBlocks(markdownText) {
  const lines = markdownText.replace(/\r\n/g, '\n').split('\n');
  const proseLines = [];
  let activeFence = null;
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    if (activeFence) {
      if (isFenceClose(line, activeFence.char, activeFence.length)) {
        activeFence = null;
      }
      proseLines.push('');
      continue;
    }
    const opened = parseFenceOpen(line);
    if (opened) {
      activeFence = opened;
      proseLines.push('');
      continue;
    }
    proseLines.push(line);
  }
  return proseLines;
}

function parseOptionalFrontmatter(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { hasFrontmatter: false, meta: null, body: normalized, bodyStartLine: 1, error: null };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return {
      hasFrontmatter: true,
      meta: null,
      body: '',
      bodyStartLine: 1,
      error: 'Missing closing YAML frontmatter delimiter ---'
    };
  }
  const rawYaml = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5);
  const bodyStartLine = normalized.slice(0, endIdx + 5).split('\n').length;
  try {
    const meta = parseYaml(rawYaml);
    return { hasFrontmatter: true, meta, body, bodyStartLine, error: null };
  } catch (err) {
    return {
      hasFrontmatter: true,
      meta: null,
      body,
      bodyStartLine,
      error: `Invalid YAML frontmatter: ${err instanceof Error ? err.message : String(err)}`
    };
  }
}

export function validateRuleIdReferencesInMarkdown(
  relPath,
  markdownBody,
  bodyStartLine,
  formalRuleIds,
  fail
) {
  const proseLines = stripFencedBlocks(markdownBody);
  const ruleRefRe = /\bFE-([A-Z][A-Z0-9]{1,11})-([0-9]{3})(?:\.\.([0-9]{3}))?\b/g;
  let validRefCount = 0;

  proseLines.forEach((line, idx) => {
    const lineNo = bodyStartLine + idx;
    for (const match of line.matchAll(ruleRefRe)) {
      const domain = match[1];
      const startStr = match[2];
      const endStr = match[3];
      if (!endStr) {
        const ruleId = `FE-${domain}-${startStr}`;
        if (!formalRuleIds.has(ruleId)) {
          fail(`[TemplateRuleRef] ${relPath}:${lineNo} references unknown rule ID "${ruleId}"`);
        } else {
          validRefCount += 1;
        }
        continue;
      }

      const startNum = Number(startStr);
      const endNum = Number(endStr);
      if (startNum > endNum || endNum - startNum > 50) {
        fail(
          `[TemplateRuleRef] ${relPath}:${lineNo} has invalid rule ID range "FE-${domain}-${startStr}..${endStr}"`
        );
        continue;
      }
      for (let n = startNum; n <= endNum; n += 1) {
        const expandedId = `FE-${domain}-${String(n).padStart(3, '0')}`;
        if (!formalRuleIds.has(expandedId)) {
          fail(
            `[TemplateRuleRef] ${relPath}:${lineNo} range "FE-${domain}-${startStr}..${endStr}" includes unknown rule ID "${expandedId}"`
          );
        } else {
          validRefCount += 1;
        }
      }
    }
  });

  return validRefCount;
}

export function validateAiTemplates(rootDir, formalRuleIds, visibility, fail) {
  const { usedGit, visibleSet } = visibility;

  for (const rel of FORMAL_AI_TEMPLATES) {
    const abs = path.join(rootDir, rel);
    if (!fs.existsSync(abs)) {
      fail(`[Template] Missing formal AI template: ${rel}`);
      continue;
    }
    if (usedGit && !visibleSet.has(rel)) {
      fail(`[Git] Formal AI template "${rel}" is ignored by Git (check .gitignore)`);
    }
    const raw = fs.readFileSync(abs, 'utf8');
    if (raw.trim().length === 0) {
      fail(`[Template] AI template is empty or whitespace-only: ${rel}`);
      continue;
    }

    let body = raw;
    let bodyStartLine = 1;
    if (rel.endsWith('.mdc')) {
      const fm = parseOptionalFrontmatter(raw);
      if (!fm.hasFrontmatter || fm.error) {
        fail(
          `[Template] Cursor .mdc template "${rel}" requires valid YAML frontmatter (${fm.error ?? 'missing ---'})`
        );
        continue;
      }
      if (typeof fm.meta?.description !== 'string' || fm.meta.description.trim().length < 10) {
        fail(
          `[Template] Cursor .mdc template "${rel}" missing non-empty description in frontmatter`
        );
      }
      if (
        !Array.isArray(fm.meta?.globs) ||
        fm.meta.globs.length === 0 ||
        !fm.meta.globs.every((g) => typeof g === 'string' && g.trim().length > 0)
      ) {
        fail(`[Template] Cursor .mdc template "${rel}" missing valid globs array in frontmatter`);
      }
      if (typeof fm.meta?.alwaysApply !== 'boolean') {
        fail(`[Template] Cursor .mdc template "${rel}" missing boolean alwaysApply in frontmatter`);
      }
      body = fm.body;
      bodyStartLine = fm.bodyStartLine;
    }

    if (body.trim().length < 40) {
      fail(`[Template] AI template body is unexpectedly empty or truncated: ${rel}`);
      continue;
    }

    const refCount = validateRuleIdReferencesInMarkdown(
      rel,
      body,
      bodyStartLine,
      formalRuleIds,
      fail
    );
    if (FORMAL_AI_RULE_TEMPLATES.includes(rel) && refCount === 0) {
      fail(`[TemplateRuleRef] AI rule template "${rel}" does not reference any formal rule ID`);
    }
  }
}

function compareStringMapField(pkgMap, lockMap, pkgRel, lockRel, fieldName, fail) {
  const pkgObj = pkgMap && typeof pkgMap === 'object' ? pkgMap : null;
  const lockObj = lockMap && typeof lockMap === 'object' ? lockMap : null;
  const pkgKeys = pkgObj ? Object.keys(pkgObj).sort() : [];
  const lockKeys = lockObj ? Object.keys(lockObj).sort() : [];

  if (pkgKeys.length === 0 && lockKeys.length === 0) return;

  for (const key of pkgKeys) {
    if (!lockObj || !(key in lockObj)) {
      fail(
        `[Lockfile] ${lockRel} packages[""].${fieldName} is missing "${key}" declared in ${pkgRel}`
      );
    } else if (lockObj[key] !== pkgObj[key]) {
      fail(
        `[Lockfile] ${lockRel} packages[""].${fieldName}["${key}"]="${String(lockObj[key])}" != ${pkgRel} "${String(pkgObj[key])}"`
      );
    }
  }
  for (const key of lockKeys) {
    if (!pkgObj || !(key in pkgObj)) {
      fail(
        `[Lockfile] ${lockRel} packages[""].${fieldName} has unexpected extra entry "${key}" not declared in ${pkgRel}`
      );
    }
  }
}

export function validatePackagesAndLockfiles(rootDir, expectedVersion, visibility, fail) {
  const { usedGit, visibleSet } = visibility;
  const seenNames = new Map();

  for (const relDir of FORMAL_PACKAGE_DIRS) {
    const pkgRel = relDir === '.' ? 'package.json' : `${relDir}/package.json`;
    const lockRel = relDir === '.' ? 'package-lock.json' : `${relDir}/package-lock.json`;
    const pkgAbs = path.join(rootDir, pkgRel);
    const lockAbs = path.join(rootDir, lockRel);

    if (!fs.existsSync(pkgAbs)) {
      fail(`[Package] Missing ${pkgRel}`);
      continue;
    }
    if (usedGit && !visibleSet.has(pkgRel)) {
      fail(`[Git] Package manifest "${pkgRel}" is ignored by Git`);
    }

    let pkg;
    try {
      pkg = readJsonFile(pkgAbs);
    } catch (err) {
      fail(
        `[Package] Failed to parse ${pkgRel}: ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }

    if (typeof pkg.name !== 'string' || pkg.name.trim().length === 0) {
      fail(`[Package] ${pkgRel} must declare a non-empty "name"`);
    } else {
      if (relDir === '.' && pkg.name !== 'modern-frontend-guidelines') {
        fail(
          `[Package] Expected root package name "modern-frontend-guidelines", got "${pkg.name}"`
        );
      }
      if (seenNames.has(pkg.name)) {
        fail(
          `[Package] Duplicate package name "${pkg.name}" in ${seenNames.get(pkg.name)} and ${pkgRel}`
        );
      }
      seenNames.set(pkg.name, pkgRel);
    }

    if (pkg.version !== expectedVersion) {
      fail(
        `[Version] ${pkgRel} version "${String(pkg.version)}" != handbookVersion "${expectedVersion}"`
      );
    }
    if (pkg.private !== true) {
      fail(`[Package] ${pkgRel} must set "private": true`);
    }
    if (pkg.license !== 'Apache-2.0') {
      fail(
        `[License] ${pkgRel} must declare "license": "Apache-2.0", got "${String(pkg.license)}"`
      );
    }
    if (pkg.engines?.node !== '^24.15.0') {
      fail(
        `[Engines] ${pkgRel} engines.node must be "^24.15.0" (within Stylelint 18 & Vitest 5 joint support), got "${String(pkg.engines?.node)}"`
      );
    }

    if (!fs.existsSync(lockAbs)) {
      fail(`[Lockfile] Missing ${lockRel}`);
      continue;
    }
    if (usedGit && !visibleSet.has(lockRel)) {
      fail(`[Git] Lockfile "${lockRel}" is ignored by Git`);
    }

    let lockJson;
    try {
      lockJson = readJsonFile(lockAbs);
    } catch (err) {
      fail(
        `[Lockfile] Failed to parse ${lockRel}: ${err instanceof Error ? err.message : String(err)}`
      );
      continue;
    }

    if (lockJson.name !== pkg.name) {
      fail(
        `[Lockfile] ${lockRel} top-level name "${String(lockJson.name)}" != ${pkgRel} "${pkg.name}"`
      );
    }
    if (lockJson.version !== pkg.version) {
      fail(
        `[Lockfile] ${lockRel} top-level version "${String(lockJson.version)}" != ${pkgRel} "${pkg.version}"`
      );
    }
    if (lockJson.lockfileVersion !== 3) {
      fail(
        `[Lockfile] ${lockRel} expected lockfileVersion 3, got "${String(lockJson.lockfileVersion)}"`
      );
    }

    const rootLockPkg = lockJson.packages?.[''];
    if (!rootLockPkg || typeof rootLockPkg !== 'object' || Array.isArray(rootLockPkg)) {
      fail(`[Lockfile] ${lockRel} is missing packages[""] root entry`);
      continue;
    }

    if (rootLockPkg.name !== pkg.name) {
      fail(
        `[Lockfile] ${lockRel} packages[""].name "${String(rootLockPkg.name)}" != ${pkgRel} "${pkg.name}"`
      );
    }
    if (rootLockPkg.version !== pkg.version) {
      fail(
        `[Lockfile] ${lockRel} packages[""].version "${String(rootLockPkg.version)}" != ${pkgRel} "${pkg.version}"`
      );
    }
    if (rootLockPkg.license !== pkg.license) {
      fail(
        `[Lockfile] ${lockRel} packages[""].license "${String(rootLockPkg.license)}" != ${pkgRel} "${pkg.license}"`
      );
    }

    for (const mapField of [
      'engines',
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies'
    ]) {
      compareStringMapField(pkg[mapField], rootLockPkg[mapField], pkgRel, lockRel, mapField, fail);
    }
  }
}

export function githubSlug(headingText) {
  const clean = headingText
    .replace(/<[^>]+>/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .trim()
    .toLowerCase();
  return clean.replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/ /g, '-');
}

function collectMarkdownSlugs(absPath, cache) {
  if (cache.has(absPath)) return cache.get(absPath);
  const lines = fs.readFileSync(absPath, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const slugs = new Set();
  const counts = new Map();
  let activeFence = null;

  for (const line of lines) {
    if (activeFence) {
      if (isFenceClose(line, activeFence.char, activeFence.length)) {
        activeFence = null;
      }
      continue;
    }
    const opened = parseFenceOpen(line);
    if (opened) {
      activeFence = opened;
      continue;
    }
    const explicit = line.match(/^<a id="((?:chapter-\d{2}|fe-[a-z0-9]+-\d{3}))"><\/a>$/);
    if (explicit) slugs.add(explicit[1]);
    const m = line.match(/^#{1,6}\s+(.+)$/);
    if (m) {
      const baseSlug = githubSlug(m[1]);
      const prev = counts.get(baseSlug) ?? 0;
      counts.set(baseSlug, prev + 1);
      slugs.add(prev === 0 ? baseSlug : `${baseSlug}-${prev}`);
    }
  }
  cache.set(absPath, slugs);
  return slugs;
}

function extractMarkdownLinkTargets(line) {
  const stripped = line.replace(/`+[^`]+`+/g, (seg, offset, full) => {
    const after = full.slice(offset + seg.length);
    if (/^\s*\]\(/.test(after)) return seg;
    return ' '.repeat(seg.length);
  });

  const targets = [];
  const linkRe = /!?\[(?:[^[\]]|\[[^\]]*\])*\]\((<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g;
  let match;
  while ((match = linkRe.exec(stripped)) !== null) {
    targets.push(match[1].replace(/^<|>$/g, ''));
  }
  return targets;
}

/**
 * 全仓一致性与质量校验：编码/换行、Git 忽略、Apache-2.0 许可与包元数据、Node 兼容范围、
 * 事实源与派生文件零漂移、章节与规则统计对账、中英规则对账、本地链接与锚点。
 */
export function verifyRepository(rootDir) {
  const errors = [];
  const fail = (msg) => errors.push(msg);

  // 1. 编码、BOM、LF 与末尾换行检查
  const delivery = inspectDelivery(rootDir, fail);
  if (!delivery)
    return {
      passed: false,
      errors,
      stats: { checkedTextFiles: 0, totalLinksChecked: 0, activeRules: 0 }
    };
  const { usedGit, files, visibleSet } = delivery;
  const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
  let checkedTextFiles = 0;

  for (const relPath of files) {
    const fullPath = path.join(rootDir, relPath);
    if (!fs.statSync(fullPath, { throwIfNoEntry: false })?.isFile()) continue;
    const ext = path.extname(relPath).toLowerCase();
    if (BINARY_EXTS.has(ext)) continue;

    const buf = fs.readFileSync(fullPath);
    if (
      buf.length >= 2 &&
      ((buf[0] === 0xff && buf[1] === 0xfe) || (buf[0] === 0xfe && buf[1] === 0xff))
    ) {
      fail(`[Encoding] UTF-16 BOM detected in file: ${relPath}`);
      continue;
    }
    if (buf.subarray(0, 8192).includes(0x00)) continue;

    checkedTextFiles += 1;
    if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
      fail(`[Encoding] UTF-8 BOM detected in text file: ${relPath}`);
    }
    let text;
    try {
      text = utf8Decoder.decode(buf);
    } catch {
      fail(`[Encoding] Invalid UTF-8 bytes in file: ${relPath}`);
      continue;
    }
    if (!CRLF_EXTS.has(ext) && text.includes('\r')) {
      fail(`[EOL] CR character detected in LF-only file: ${relPath}`);
    }
    if (text.length > 0 && !text.endsWith('\n')) {
      fail(`[EOF] Missing trailing newline in text file: ${relPath}`);
    }
  }

  // 3. 规则事实源与派生文件只读比对
  const validation = validateHandbook(rootDir);
  if (!validation.valid) {
    for (const err of validation.errors) {
      fail(`[Rules] ${err.file}${err.ruleId ? ` [${err.ruleId}]` : ''}: ${err.message}`);
    }
    return {
      passed: false,
      errors,
      stats: { checkedTextFiles, totalLinksChecked: 0, activeRules: 0 }
    };
  }

  const expectedFiles = buildExpectedArtifacts(validation.data);
  const generatedCheck = checkGeneratedArtifacts(rootDir, expectedFiles);
  if (!generatedCheck.inSync) {
    for (const issue of generatedCheck.issues) {
      fail(`[Generated] ${issue.message}`);
    }
  }

  // 确认每个派生文件均未被 Git 忽略
  for (const rel of expectedFiles.keys()) {
    if (usedGit && !visibleSet.has(rel)) {
      fail(`[Git] Generated deliverable "${rel}" is ignored by Git`);
    }
  }

  // 3.5 校验全部正式 AI 模板（存在性、Git 可见性、非空、格式及规则 ID 有效性）
  const formalRuleIds = new Set(validation.data.rules.map((r) => r.metadata.id));
  validateAiTemplates(rootDir, formalRuleIds, { usedGit, visibleSet }, fail);

  // 4. 六套包与锁文件一致性、Apache-2.0 许可证与 Node 兼容范围对齐校验
  const expectedVersion = validation.data.handbookVersion;
  const escapedVersion = expectedVersion.replace(/\./g, '\\.');
  validatePackagesAndLockfiles(rootDir, expectedVersion, { usedGit, visibleSet }, fail);
  const pkg = fs.existsSync(path.join(rootDir, 'package.json'))
    ? readJsonFile(path.join(rootDir, 'package.json'))
    : {};

  const licenseAbs = path.join(rootDir, 'LICENSE');
  if (fs.existsSync(licenseAbs)) {
    const licenseText = fs.readFileSync(licenseAbs, 'utf8');
    if (
      !licenseText.includes('Apache License') ||
      !licenseText.includes('Version 2.0, January 2004') ||
      !licenseText.includes('http://www.apache.org/licenses/')
    ) {
      fail('[License] Root LICENSE does not match standard Apache License 2.0 header');
    }
    if (!licenseText.includes('Copyright [yyyy] [name of copyright owner]')) {
      fail(
        '[License] Root LICENSE must preserve the standard Apache 2.0 Appendix placeholder without fabricated copyright claims'
      );
    }
  }

  const expectedNodeRange = pkg.engines?.node ?? '^24.15.0';
  const nodeRangeDocs = [
    'README.md',
    'README_EN.md',
    'AGENTS.md',
    'CONTRIBUTING.md',
    'docs/tooling-and-coverage.md'
  ];
  for (const rel of nodeRangeDocs) {
    const abs = path.join(rootDir, rel);
    if (!fs.existsSync(abs)) continue;
    const text = fs.readFileSync(abs, 'utf8');
    if (!text.includes(expectedNodeRange)) {
      fail(`[Engines] Expected Node range "${expectedNodeRange}" missing in ${rel}`);
    }
    if (text.includes('>=24.15.0') || text.includes('>= 24.15.0')) {
      fail(
        `[Engines] Stale Node range ">=24.15.0" still present in ${rel} (should be ${expectedNodeRange})`
      );
    }
  }

  const versionTargets = [
    ['README.md', new RegExp(`(?:^|[^0-9.])v?${escapedVersion}(?:$|[^0-9.])`)],
    ['README_EN.md', new RegExp(`(?:^|[^0-9.])v?${escapedVersion}(?:$|[^0-9.])`)],
    ['AGENTS.md', new RegExp(`(?:^|[^0-9.])v?${escapedVersion}(?:$|[^0-9.])`)],
    ['CONTRIBUTING.md', new RegExp(`(?:^|[^0-9.])v?${escapedVersion}(?:$|[^0-9.])`)],
    ['ai/AGENTS.md', new RegExp(`(?:^|[^0-9.])v?${escapedVersion}(?:$|[^0-9.])`)],
    ['现代前端开发手册（凌霄版）.md', new RegExp(`v${escapedVersion}`)],
    ['generated/handbook.en.md', new RegExp(`v${escapedVersion}`)],
    ['generated/rule-reference.en.md', new RegExp(`v${escapedVersion}`)],
    ['generated/gate-matrix.md', new RegExp(`v${escapedVersion}`)]
  ];
  for (const [rel, pattern] of versionTargets) {
    const abs = path.join(rootDir, rel);
    if (!fs.existsSync(abs)) continue;
    const text = fs.readFileSync(abs, 'utf8');
    if (!pattern.test(text)) {
      fail(`[Version] Expected version ${expectedVersion} missing in ${rel}`);
    }
  }

  validateSourceClaims(rootDir, validation.data.sourcesRegistry.sources, fail);
  // 5. 章节统计与规则数量全仓对账（R8：防止 README / EN README / 路线图与注册表脱节）
  const chapters = validation.data.chaptersRegistry.chapters;
  const totalChapters = chapters.length;
  const implementedChapters = chapters.filter((c) => c.status === 'implemented').length;
  const plannedChapters = chapters.filter((c) => c.status === 'planned').length;
  const totalRules = validation.data.rules.length;
  const levelCounts = { 强制: 0, 推荐: 0, 参考: 0 };
  for (const r of validation.data.rules) {
    levelCounts[r.metadata.level] += 1;
  }

  // Secondary counts can drift independently from the summary at the top.
  // Only inspect current descriptions, never snapshots in the changelog or evaluation log.
  for (const rel of [
    'README.md',
    'README_EN.md',
    'site/index.md',
    'site/en/index.md',
    'docs/architecture-and-decisions.md'
  ]) {
    const file = path.join(rootDir, rel);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8').replaceAll('**', '');
    for (const [pattern, expected] of [
      [
        /(\d+)\s*(?:张单条规则卡|份详情 JSON|条真实派生规则|条正式生效规则|single-rule cards)/gi,
        totalRules
      ],
      [
        /(?<=全部 |章节 |章 |all )(\d+)\s*(?:条正式规则|(?:active |formal |real generated )?rules\b)/gi,
        totalRules
      ],
      [/(\d+)\s*(?:份确定性产物|deterministic artifacts)/gi, expectedFiles.size],
      [/(?<=派生产物（)(\d+)\s*份(?=）)/g, expectedFiles.size]
    ]) {
      for (const [claim, count] of text.matchAll(pattern)) {
        if (Number(count) !== expected)
          fail('[Stats] ' + claim + ' in ' + rel + ' should use ' + expected);
      }
    }
  }

  const readmeZhPath = path.join(rootDir, 'README.md');
  if (fs.existsSync(readmeZhPath)) {
    const zh = fs.readFileSync(readmeZhPath, 'utf8');
    const zhStatsPattern =
      plannedChapters === 0
        ? new RegExp(
            `(?:全部\\s*\\*\\*${implementedChapters}\\*\\*\\s*个章节|已实施\\s*\\*\\*${implementedChapters}\\*\\*\\s*个章节)[\\s\\S]{0,120}\\*\\*${totalRules}\\*\\*\\s*条正式规则`
          )
        : new RegExp(
            `已实施\\s*\\*\\*${implementedChapters}\\*\\*\\s*个章节[\\s\\S]{0,80}\\*\\*${totalRules}\\*\\*\\s*条正式规则[\\s\\S]{0,40}其余\\s*\\*\\*${plannedChapters}\\*\\*\\s*个计划章节`
          );
    if (!zhStatsPattern.test(zh)) {
      fail(
        `[Stats] README.md chapter/rule statistics do not match handbook registry (expected implemented=${implementedChapters}, planned=${plannedChapters}, totalRules=${totalRules})`
      );
    }
    const zhLevelPattern = new RegExp(
      `\\*\\*${levelCounts['强制']}\\s*条【强制】\\*\\*[\\s\\S]{0,12}\\*\\*${levelCounts['推荐']}\\s*条【推荐】\\*\\*[\\s\\S]{0,12}\\*\\*${levelCounts['参考']}\\s*条【参考】\\*\\*`
    );
    if (!zhLevelPattern.test(zh)) {
      fail('[Stats] README.md rule level counts do not match handbook registry');
    }
  }

  const readmeEnPath = path.join(rootDir, 'README_EN.md');
  if (fs.existsSync(readmeEnPath)) {
    const en = fs.readFileSync(readmeEnPath, 'utf8');
    const enStatsPattern =
      plannedChapters === 0
        ? new RegExp(
            `(?:All\\s*\\*\\*${implementedChapters}\\*\\*\\s*(?:of\\s*\\*\\*${totalChapters}\\*\\*\\s*)?chapters|\\*\\*${implementedChapters}\\*\\*\\s+of\\s+\\*\\*${totalChapters}\\*\\*\\s+chapters)`
          )
        : new RegExp(
            `remaining\\s*\\*\\*${plannedChapters}\\*\\*\\s*planned chapters out of\\s*${totalChapters}[\\s\\S]{0,60}\\*\\*${implementedChapters}\\*\\*\\s*chapters`
          );
    if (!enStatsPattern.test(en)) {
      fail(
        `[Stats] README_EN.md chapter statistics do not match handbook registry (expected implemented=${implementedChapters}, planned=${plannedChapters}, total=${totalChapters})`
      );
    }
    const enRulePattern = new RegExp(
      `\\*\\*${totalRules}\\s+Formal Active Rules\\*\\*[\\s\\S]{0,40}\\*\\*${levelCounts['强制']}\\s+Mandatory[\\s\\S]{0,30}\\*\\*${levelCounts['推荐']}\\s+Recommended[\\s\\S]{0,30}\\*\\*${levelCounts['参考']}\\s+Reference`
    );
    if (!enRulePattern.test(en)) {
      fail('[Stats] README_EN.md rule level statistics do not match handbook registry');
    }
  }

  const roadmapPath = path.join(rootDir, 'docs/roadmap.md');
  if (fs.existsSync(roadmapPath)) {
    const roadmap = fs.readFileSync(roadmapPath, 'utf8');
    const roadmapPattern =
      plannedChapters === 0
        ? new RegExp(
            `(?:全部\\s*${implementedChapters}\\s*个章节|${implementedChapters}\\s*个章节均已)[\\s\\S]{0,120}${totalRules}\\s*条正式`
          )
        : new RegExp(
            `仅在\\s*${implementedChapters}\\s*个章节[\\s\\S]{0,80}${totalRules}\\s*条正式条款，其余\\s*${plannedChapters}\\s*个章节`
          );
    if (!roadmapPattern.test(roadmap.split(/^## /m, 1)[0])) {
      fail(
        `[Stats] docs/roadmap.md chapter/rule statistics do not match handbook registry (expected implemented=${implementedChapters}, planned=${plannedChapters}, totalRules=${totalRules})`
      );
    }
    // Reconcile the current table only. History may legitimately repeat IDs and old counts.
    const overview =
      roadmap.split(/^## 二十章当前规则总览[ \t]*\r?$/m)[1]?.split(/^## /m, 1)[0] ?? '';
    const expected = new Map(
      chapters.filter((ch) => ch.status === 'implemented').map((ch) => [ch.code, []])
    );
    for (const { metadata } of validation.data.rules) {
      expected.get(metadata.chapter)?.push('`' + metadata.id + '`【' + metadata.level + '】');
    }
    const prefix = '[Stats] docs/roadmap.md current rule overview';
    for (const line of overview.split(/\r?\n/)) {
      if (!/^\|\s*\d+\s*\|/.test(line)) continue;
      const cells = line.split('|').map((cell) => cell.trim());
      const chapter = cells[1];
      const entries = expected.get(chapter);
      if (!entries) {
        fail(`${prefix}: unknown or duplicate chapter ${chapter}`);
        continue;
      }
      expected.delete(chapter);
      const listed = (cells[6] ?? '')
        .split('、')
        .map((entry) => entry.trim())
        .sort();
      entries.sort();
      if (
        cells.length !== 8 ||
        cells[5] !== String(entries.length) ||
        listed.length !== entries.length ||
        listed.some((entry, index) => entry !== entries[index])
      ) {
        fail(
          `${prefix}: chapter ${chapter} count, IDs or levels differ from the handbook (expected ${entries.length}, listed ${listed.length})`
        );
      }
    }
    for (const chapter of expected.keys()) fail(`${prefix}: missing chapter ${chapter}`);
  }

  // 6. 中文正式规则与英文速查表 1:1 严格对账
  const enRefAbs = path.join(rootDir, 'generated/rule-reference.en.md');
  if (fs.existsSync(enRefAbs)) {
    const enText = fs.readFileSync(enRefAbs, 'utf8');
    const enChPattern =
      plannedChapters === 0
        ? new RegExp(
            `\\*\\*${implementedChapters}\\*\\*\\s+of\\s+\\*\\*${totalChapters}\\*\\*\\s+chapters[\\s\\S]{0,80}\\*\\*0\\*\\*\\s+chapters remain empty`
          )
        : new RegExp(
            `\\*\\*${implementedChapters}\\*\\*\\s+of\\s+\\*\\*${totalChapters}\\*\\*\\s+chapters[\\s\\S]{0,80}\\*\\*${plannedChapters}\\*\\*\\s+chapters remain planned`
          );
    if (!enChPattern.test(enText)) {
      fail(
        `[Stats] generated/rule-reference.en.md chapter progress does not match registry (expected implemented=${implementedChapters}, planned=${plannedChapters}, total=${totalChapters})`
      );
    }

    const rowRe =
      /^\|\s*`(FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3})`\s*\|\s*(Mandatory|Recommended|Reference)\s*\|\s*([0-9]{2})\s*\|\s*`([A-Z][A-Z0-9]{1,11})`\s*\|/gm;
    const enMap = new Map();
    for (const match of enText.matchAll(rowRe)) {
      const [, id, levelEn, chapter, domain] = match;
      if (enMap.has(id)) {
        fail(`[EN Rule Ref] Duplicate rule row for ${id}`);
      }
      enMap.set(id, { levelEn, chapter, domain });
    }

    const formalIds = new Set();
    for (const parsed of validation.data.rules) {
      const meta = parsed.metadata;
      formalIds.add(meta.id);
      const enRow = enMap.get(meta.id);
      if (!enRow) {
        fail(`[EN Rule Ref] Missing rule ${meta.id} in generated/rule-reference.en.md`);
        continue;
      }
      const expectedLevelEn = LEVEL_ZH_TO_EN.get(meta.level);
      if (
        enRow.levelEn !== expectedLevelEn ||
        enRow.chapter !== meta.chapter ||
        enRow.domain !== meta.domain
      ) {
        fail(
          `[EN Rule Ref] Metadata mismatch for ${meta.id}: expected (${expectedLevelEn}, ch ${meta.chapter}, ${meta.domain}), got (${enRow.levelEn}, ch ${enRow.chapter}, ${enRow.domain})`
        );
      }
    }
    for (const enId of enMap.keys()) {
      if (!formalIds.has(enId)) {
        fail(`[EN Rule Ref] Extra unknown rule ${enId} in generated/rule-reference.en.md`);
      }
    }
  }

  // 7. 本地 Markdown 相对链接与锚点可达性校验
  const docsDir = path.join(rootDir, 'docs');
  const docsMd = fs.existsSync(docsDir)
    ? fs
        .readdirSync(docsDir)
        .filter((f) => f.endsWith('.md'))
        .sort()
        .map((f) => `docs/${f}`)
    : [];

  const mdFilesToCheck = [
    'README.md',
    'README_EN.md',
    'AGENTS.md',
    'CONTRIBUTING.md',
    'CHANGELOG.md',
    'downstream/README.md',
    'ai/README.md',
    'ai/AGENTS.md',
    'ai/AGENTS.en.md',
    'ai/CLAUDE.md',
    'examples/react-next/README.md',
    'examples/vue-nuxt/README.md',
    'examples/angular/README.md',
    'examples/svelte-kit/README.md',
    '现代前端开发手册（凌霄版）.md',
    'generated/rule-reference.en.md',
    'generated/gate-matrix.md',
    ...docsMd
  ];

  const slugCache = new Map();
  let totalLinksChecked = 0;

  for (const relMd of mdFilesToCheck) {
    const absMd = path.join(rootDir, relMd);
    if (!fs.existsSync(absMd)) {
      fail(`[Links] Expected markdown file missing: ${relMd}`);
      continue;
    }
    const baseDir = path.dirname(absMd);
    const selfSlugs = collectMarkdownSlugs(absMd, slugCache);
    const lines = fs.readFileSync(absMd, 'utf8').replace(/\r\n/g, '\n').split('\n');
    let activeFence = null;

    lines.forEach((line, idx) => {
      if (activeFence) {
        if (isFenceClose(line, activeFence.char, activeFence.length)) {
          activeFence = null;
        }
        return;
      }
      const opened = parseFenceOpen(line);
      if (opened) {
        activeFence = opened;
        return;
      }

      for (const rawUrl of extractMarkdownLinkTargets(line)) {
        totalLinksChecked += 1;
        if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawUrl)) {
          if (!/^(?:https?|mailto):/i.test(rawUrl)) {
            fail(`[Links] ${relMd}:${idx + 1} unsupported URL scheme: ${rawUrl}`);
          }
          continue;
        }
        if (rawUrl.startsWith('#')) {
          const anchor = decodeURIComponent(rawUrl.slice(1));
          if (!selfSlugs.has(anchor)) {
            fail(`[Links] ${relMd}:${idx + 1} broken self-anchor: ${rawUrl}`);
          }
          continue;
        }
        const [relPart, hashPart] = rawUrl.split('#');
        const targetAbs = path.resolve(baseDir, decodeURIComponent(relPart));
        const target = fs.statSync(targetAbs, { throwIfNoEntry: false });
        if (!target) {
          fail(`[Links] ${relMd}:${idx + 1} missing target path: ${rawUrl}`);
          continue;
        }
        if (hashPart && target.isFile() && targetAbs.endsWith('.md')) {
          const targetSlugs = collectMarkdownSlugs(targetAbs, slugCache);
          const anchor = decodeURIComponent(hashPart);
          if (!targetSlugs.has(anchor)) {
            fail(`[Links] ${relMd}:${idx + 1} broken target anchor: ${rawUrl}`);
          }
        }
      }
    });
  }

  return {
    passed: errors.length === 0,
    errors,
    usedGit,
    stats: {
      checkedTextFiles,
      totalLinksChecked,
      activeRules: validation.data.rules.length
    }
  };
}
