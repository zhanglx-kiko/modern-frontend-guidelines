import { isDeepStrictEqual } from 'node:util';
import { codeSignals, escapeMarkdownTableCell } from './lib/generator-core.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import {
  FORMAL_AI_RULE_TEMPLATES,
  validateRuleIdReferencesInMarkdown
} from './lib/repo-checker.mjs';
import { validateHandbook } from './lib/rule-validator.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function stripFencedCodeBlocks(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLen = 0;

  for (const line of lines) {
    if (!inFence) {
      const m = line.match(/^\s{0,3}(`{3,}|~{3,})/);
      if (m) {
        inFence = true;
        fenceChar = m[1][0];
        fenceLen = m[1].length;
        continue;
      }
      out.push(line);
    } else {
      const closeRe = new RegExp(`^\\s{0,3}${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRe.test(line)) {
        inFence = false;
      }
    }
  }
  return out.join('\n');
}

function listMarkdownFiles(dir, baseDir) {
  const results = [];
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listMarkdownFiles(abs, baseDir));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push({ abs, rel: path.relative(baseDir, abs).replace(/\\/g, '/') });
    }
  }
  return results;
}

function parseFrontmatter(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { ok: false, error: 'Missing YAML frontmatter opening delimiter ---' };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { ok: false, error: 'Missing YAML frontmatter closing delimiter ---' };
  }
  const rawYaml = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5);
  try {
    const meta = parseYaml(rawYaml);
    return { ok: true, meta, body };
  } catch (error) {
    return {
      ok: false,
      error: `Invalid YAML frontmatter: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}

export function validateSkillGuidance(skillText, workflows, expectedIds) {
  const errors = [];
  const hardTriggerTerms = [
    '文件',
    '下载',
    '导出',
    '跨请求',
    '共享状态',
    '并发',
    '乱序',
    '竞态',
    '非幂等',
    '回执',
    '权限',
    '安全',
    '支付',
    '持久写入',
    '直接判 T3',
    '不得降为 T2',
    'files',
    'downloads',
    'exports',
    'cross-request',
    'shared state',
    'concurrency',
    'out-of-order',
    'races',
    'non-idempotent',
    'receipts',
    'permissions',
    'security',
    'payments',
    'persistent writes',
    'requires T3',
    'never downgrade to T2'
  ];
  const hardTriggerBlock =
    skillText.split(/\r?\n/).find((line) => line.includes('高影响硬触发')) ?? '';
  const requiredLookupExamples = [
    '`node scripts/lookup.mjs setInterval`',
    '`node scripts/lookup.mjs "Content-Type"`',
    '`node scripts/lookup.mjs "aria-modal"`'
  ];
  if (requiredLookupExamples.some((example) => !skillText.includes(example))) {
    errors.push(
      '[Guidance] SKILL.md lookup examples must keep complete node commands and code fences'
    );
  }
  if (/`(?:\r?\n)?ode scripts\/lookup\.mjs|Open`rules|lookup\.mjs \S+`or/i.test(skillText)) {
    errors.push('[Guidance] SKILL.md contains a damaged lookup command or inline-code boundary');
  }
  if (!/\]\((?:\.\/)?workflows\.md\)/.test(skillText)) {
    errors.push('[Index] SKILL.md must link to workflows.md');
  }
  for (const [name, text] of [
    ['SKILL.md', skillText],
    ['workflows.md', workflows]
  ]) {
    const count = validateRuleIdReferencesInMarkdown(name, text, 1, expectedIds, (msg) =>
      errors.push(msg)
    );
    if (!count) errors.push(`[Guidance] ${name} must reference formal rule IDs`);
  }

  // The site includes the same two regions. Compare references per prompt so that
  // swapping two valid IDs in one language cannot pass a document-wide set check.
  function promptReferences(language) {
    const start = `<!-- #region ${language} -->`;
    const end = `<!-- #endregion ${language} -->`;
    const region = workflows.split(start)[1]?.split(end);
    if (region?.length !== 2 || !/^### /m.test(region[0])) {
      errors.push(`[Guidance] workflows.md missing or empty ${language} prompt region`);
      return [];
    }
    return region[0]
      .split(/^### /m)
      .slice(1)
      .map((section) => {
        const ids = section.match(/\bFE-[A-Z][A-Z0-9]{1,11}-\d{3}\b/g) ?? [];
        if (!ids.length || !/^> \S/m.test(section)) {
          errors.push(
            `[Guidance] Missing quoted prompt or rule in workflows.md: ${section.split('\n')[0]}`
          );
        }
        return ids.sort().join(',');
      });
  }
  if (
    !skillText.includes('不要整读') ||
    !skillText.includes('不要整读 `workflows.md`') ||
    !skillText.includes('Skip workflows.md') ||
    !/Do not read the full dictionary or JSON router/i.test(skillText) ||
    !['T0', 'T1', 'T2', 'T3', 'scripts/lookup.mjs'].every((term) => skillText.includes(term)) ||
    hardTriggerTerms.some((term) => !hardTriggerBlock.includes(term)) ||
    !skillText.includes('必读正文') ||
    !skillText.includes('node scripts/lookup.mjs --spec <ID>') ||
    !workflows.includes('node scripts/lookup.mjs --spec <ID>') ||
    !workflows.includes('直接判 T3') ||
    !workflows.includes('requires T3') ||
    /Open the linked slice|刻意不携带本仓测试路径|分列格式、静态、类型、单测、构建|Separate format, static checks, types, units, builds/i.test(
      skillText + '\n' + workflows
    )
  ) {
    errors.push(
      '[Guidance] Keep card-first, bounded lookup, 必读正文 extraction and explicit T3 hard-trigger guidance'
    );
  }
  const zh = promptReferences('zh');
  const en = promptReferences('en');
  if (zh.length !== en.length || zh.some((ids, index) => ids !== en[index])) {
    errors.push('[Guidance] workflows.md language sections disagree on tasks or rule IDs');
  }
  return errors;
}

export function validateDownstreamTemplates(templates) {
  const errors = [];
  const triggerTerms = {
    zh: [
      '文件',
      '下载',
      '导出',
      '跨请求',
      '共享状态',
      '并发',
      '乱序',
      '竞态',
      '非幂等',
      '回执',
      '权限',
      '安全',
      '支付',
      '持久写入',
      '直接判 T3',
      '不得降为 T2'
    ],
    en: [
      'files',
      'downloads',
      'exports',
      'cross-request',
      'shared state',
      'concurrency',
      'out-of-order',
      'races',
      'non-idempotent',
      'receipts',
      'permissions',
      'security',
      'payments',
      'persistent writes',
      'requires T3',
      'never downgrade to T2'
    ]
  };
  for (const [file, content] of Object.entries(templates)) {
    const english = file.includes('.en.') || file.endsWith('copilot-instructions.md');
    const triggerBlock =
      content
        .split(/\r?\n/)
        .find((line) =>
          english
            ? line.includes('T3 covers')
            : line.includes('T3 覆盖') || line.includes('T3 涉及')
        ) ?? '';
    const missingTrigger = triggerTerms[english ? 'en' : 'zh'].find(
      (term) => !triggerBlock.includes(term)
    );
    if (
      !['<SKILL_DIR>/SKILL.md', 'T0', 'T1', 'T2', 'T3', 'scripts/lookup.mjs'].every((term) =>
        content.includes(term)
      ) ||
      missingTrigger ||
      !content.includes('必读正文') ||
      /按版本、渲染模式和任务选切片|load only the matching domain reference slices|分列格式、静态、类型、单测、构建|Separate format, static checks, types, units, builds/i.test(
        content
      )
    ) {
      errors.push(
        `[Template] ${file} must give the local skill path, 必读正文 extraction, every hard T3 trigger and impact tiers without contradictory routing`
      );
    }
    const hasCardRouting = english
      ? /single-rule cards/i.test(content) && /chapter slice only when/i.test(content)
      : /单条规则卡/.test(content) && /再读章节切片/.test(content);
    const hasImpactScopedVerification = english
      ? /according to the change impact/i.test(content) &&
        /Do not require every check on every task/i.test(content)
      : /按变更影响等级/.test(content) && /不要求每轮跑完所有检查/.test(content);
    if (!hasCardRouting) errors.push(`[Template] ${file} has stale slice-first routing guidance`);
    if (!hasImpactScopedVerification) {
      errors.push(`[Template] ${file} has stale all-checks delivery guidance`);
    }
  }
  return errors;
}

export function validateRuleCard(text, meta, version, file) {
  const { id, level } = meta;
  const errors = [];
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes > 4096) errors.push(`[RuleCards] ${id} exceeds 4096 bytes (${bytes})`);
  if (
    !text.startsWith(`# ${id} · `) ||
    !text.includes(`> v${version} · 【${level}】`) ||
    !['**执行摘要**', '**适用**', '**场景信号**', '## 验证方法', '**例外**'].every((term) =>
      text.includes(term)
    ) ||
    !/^[-] \S/m.test(text)
  )
    errors.push(`[RuleCards] ${id} missing identity, scope or verification steps`);
  if (
    /本仓|本手册|本项目|Rule Explorer|rule-explorer|index\.json|no-store|(?:tests|scripts\/(?!lookup\.mjs\b)|fixtures|schemas|generated|examples|handbook)\/|verify:|\.test\.ts|\.spec\.ts|eslint\.config\.mjs|样板/iu.test(
      text
    )
  )
    errors.push(`[RuleCards] ${id} contains repository-specific content`);
  if (text.includes('**必读正文**') && !text.includes(`node scripts/lookup.mjs --spec ${id}`)) {
    errors.push(
      `[RuleCards] ${id} mandatory extraction must show the complete node lookup command`
    );
  }
  if (text.includes('**摘录未收全**') && !text.includes('不要仅凭本卡摘录作出结论')) {
    errors.push(`[RuleCards] ${id} incomplete excerpt must warn against relying on the card alone`);
  }
  const refs = [...text.matchAll(/\]\((\.\.\/references\/[^)]+)\)/g)].map((match) => match[1]);
  if (!refs.length || refs.some((ref) => ref !== `../references/${file}#${id.toLowerCase()}`))
    errors.push(`[RuleCards] ${id} must target its exact chapter and anchor`);
  return errors;
}

export function validateRouterEntry(row, meta, dictionaryLine) {
  const errors = [];
  const id = meta.id;
  if (
    !row ||
    row.titleEn !== meta.titleEn ||
    row.titleZh !== meta.titleZh ||
    row.level !== meta.level ||
    !isDeepStrictEqual(row.scope, meta.scope) ||
    !isDeepStrictEqual(row.codeSignals, codeSignals[id] ?? [])
  ) {
    errors.push(`[Router] ${id} title, level, scope or code signals disagree with source`);
  }
  const terms = [
    ...meta.keywords.zh,
    ...meta.keywords.en,
    ...meta.scope.scenarios,
    ...(codeSignals[id] ?? [])
  ];
  if (
    !dictionaryLine ||
    terms.some((word) => !dictionaryLine.includes(escapeMarkdownTableCell(word)))
  )
    errors.push(`[Dictionary] ${id} missing task or code signal`);
  if (
    !Array.isArray(row?.keywordsZh) ||
    !Array.isArray(row?.keywordsEn) ||
    meta.keywords.zh.some((word) => !row.keywordsZh.includes(word)) ||
    meta.keywords.en.some((word) => !row.keywordsEn.includes(word))
  )
    errors.push(`[Router] ${id} missing source keywords`);
  return errors;
}

export function validateDictionaryTargets(dictText, seenInSlices) {
  const errors = [];
  const seen = new Set();
  for (const line of dictText.split(/\r?\n/)) {
    const id = line.match(/^\|\s*`(FE-[A-Z][A-Z0-9]{1,11}-\d{3})`\s*\|/)?.[1];
    if (!id) continue;
    const fileName = seenInSlices.get(id);
    const cardTarget = `../rules/${id}.md`;
    if (
      !fileName ||
      !line.includes(`](${cardTarget})`) ||
      (line.match(/\]\(/g) ?? []).length !== 1
    ) {
      errors.push(`[Dictionary] ${id} must link to its single-rule card`);
    }
    if (seen.has(id)) errors.push(`[Dictionary] Duplicate entry for ${id}`);
    seen.add(id);
  }
  for (const id of seenInSlices.keys()) {
    if (!seen.has(id)) errors.push(`[Dictionary] Missing row for ${id}`);
  }
  return errors;
}

function markdownAnchors(text) {
  const anchors = new Set();
  const explicit = /<a\s+id=["']([^"']+)["']\s*><\/a>/gi;
  for (const match of text.matchAll(explicit)) anchors.add(match[1].toLowerCase());
  let fence = null;
  for (const line of text.split(/\r?\n/)) {
    const open = line.match(/^\s*(`{3,}|~{3,})/);
    if (open) {
      if (fence === null) fence = open[1][0];
      else if (open[1][0] === fence) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const heading = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (!heading) continue;
    const slug = heading[1]
      .replace(/`([^`]*)`/g, '$1')
      .replace(/<[^>]*>/g, '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M} _-]/gu, '')
      .trim()
      .replace(/[\s_]+/g, '-');
    if (slug) anchors.add(slug);
  }
  return anchors;
}

export function validateSkillAnchors(dictText, sliceTexts) {
  const errors = [];
  for (const line of dictText.split(/\r?\n/)) {
    const rowId = line.match(/^\|\s*`(FE-[A-Z][A-Z0-9]{1,11}-\d{3})`\s*\|/)?.[1];
    const linkPattern = /\]\((?:\.\.\/references\/)?([^\s)#]+\.md)#([^\s)]+)\)/g;
    for (const match of line.matchAll(linkPattern)) {
      const [, rawFileName, fragment] = match;
      const fileName = path.basename(rawFileName);
      const sliceText = sliceTexts.get(fileName);
      if (!sliceText) {
        errors.push(`[Anchor] Link targets missing skill slice ${fileName}`);
        continue;
      }
      let decodedFragment;
      try {
        decodedFragment = decodeURIComponent(fragment).toLowerCase();
      } catch {
        errors.push(`[Anchor] Link contains malformed encoded fragment #${fragment}`);
        continue;
      }
      if (!markdownAnchors(sliceText).has(decodedFragment)) {
        errors.push(`[Anchor] ${fileName} does not contain fragment #${fragment}`);
      }
      if (rowId && decodedFragment !== rowId.toLowerCase()) {
        errors.push(`[Anchor] ${rowId} links to mismatched fragment #${fragment}`);
      }
    }
  }
  return errors;
}

export function validateSkillRouteTable(skillText, seenInSlices) {
  const errors = [];
  const routeLines = skillText
    .split(/\r?\n/)
    .filter((line) => line.startsWith('|') && /FE-[A-Z][A-Z0-9]{1,11}-\d{3}/.test(line));

  if (!routeLines.length) errors.push('[RouteTable] No example routes');
  for (const line of routeLines) {
    if (/\]\((?:\.\/)?references\//.test(line))
      errors.push('[RouteTable] Examples must open cards before chapter materials');
    for (const [, label, target] of line.matchAll(
      /\[(FE-[A-Z][A-Z0-9]{1,11}-\d{3})\]\(([^)]+)\)/g
    )) {
      if (target !== `rules/${label}.md`)
        errors.push(`[RouteTable] ${label} linked to a different rule: ${target}`);
    }
    const ids = [
      ...new Set([...line.matchAll(/\b(FE-[A-Z][A-Z0-9]{1,11}-\d{3})\b/g)].map((match) => match[1]))
    ];
    const linkedCards = new Set(
      [...line.matchAll(/\]\(rules\/(FE-[A-Z][A-Z0-9]{1,11}-\d{3})\.md\)/g)].map(
        (match) => match[1]
      )
    );
    for (const id of ids) {
      const expectedFile = seenInSlices.get(id);
      if (!expectedFile) {
        errors.push(`[RouteTable] ${id} is not present in the skill domain slices`);
      } else if (!linkedCards.has(id)) {
        errors.push(`[RouteTable] ${id} must link to its single-rule card`);
      }
    }
  }

  return errors;
}

function checkInternalLinksInSkillDir(skillDir, errors) {
  const canonicalRoot = path.resolve(skillDir);
  const mdFiles = listMarkdownFiles(canonicalRoot, canonicalRoot);
  // Many cards point to the same index. Only reuse successful checks within this isolated copy.
  const existingTargets = new Set();
  const linkRe = /(?<!!)\[[^\]]+\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

  for (const file of mdFiles) {
    const content = fs.readFileSync(file.abs, 'utf8');
    const prose = stripFencedCodeBlocks(content);
    let match;
    while ((match = linkRe.exec(prose)) !== null) {
      const rawTarget = match[1];
      if (
        rawTarget.startsWith('http://') ||
        rawTarget.startsWith('https://') ||
        rawTarget.startsWith('mailto:') ||
        rawTarget.startsWith('#')
      ) {
        continue;
      }
      const cleanPath = rawTarget.split('#')[0];
      const resolved = path.resolve(path.dirname(file.abs), cleanPath);
      const relFromSkillRoot = path.relative(canonicalRoot, resolved);
      if (relFromSkillRoot.startsWith('..') || path.isAbsolute(relFromSkillRoot)) {
        errors.push(
          `[OfflineBoundary] ${file.rel} contains link escaping skill directory: "${rawTarget}"`
        );
        continue;
      }
      if (existingTargets.has(resolved)) continue;
      if (!fs.statSync(resolved, { throwIfNoEntry: false })) {
        errors.push(`[BrokenLink] ${file.rel} links to missing internal target: "${rawTarget}"`);
      } else {
        existingTargets.add(resolved);
      }
    }
  }
}

export function verifySkills(rootDir = repoRoot, handbook = validateHandbook(rootDir)) {
  const errors = [];
  const skillName = 'modern-frontend-guidelines';
  const skillDir = path.join(rootDir, 'skills', skillName);

  if (!fs.existsSync(skillDir)) {
    return { ok: false, errors: [`Missing skill directory: skills/${skillName}`] };
  }

  const skillMdPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    return { ok: false, errors: [`Missing SKILL.md under skills/${skillName}`] };
  }

  const skillText = fs.readFileSync(skillMdPath, 'utf8');
  const templatePaths = FORMAL_AI_RULE_TEMPLATES;
  const templateErrors = [];
  const templateContents = {};
  for (const rel of templatePaths) {
    const abs = path.join(rootDir, rel);
    if (!fs.existsSync(abs)) templateErrors.push(`[Template] Missing ${rel}`);
    else templateContents[rel] = fs.readFileSync(abs, 'utf8');
  }
  errors.push(...templateErrors, ...validateDownstreamTemplates(templateContents));
  const parsed = parseFrontmatter(skillText);
  if (!parsed.ok) {
    errors.push(`[Frontmatter] ${parsed.error}`);
  } else {
    const meta = parsed.meta;
    if (typeof meta?.name !== 'string' || meta.name !== skillName) {
      errors.push(`[Frontmatter] name must match directory "${skillName}", got "${meta?.name}"`);
    }
    if (
      typeof meta?.name === 'string' &&
      (meta.name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(meta.name))
    ) {
      errors.push(
        `[Frontmatter] name violates Agent Skills spec (<=64 lowercase/hyphen): "${meta.name}"`
      );
    }
    if (
      typeof meta?.description !== 'string' ||
      meta.description.trim().length < 20 ||
      meta.description.length > 1024
    ) {
      errors.push('[Frontmatter] description must be a non-empty string within 20..1024 chars');
    }
    if (meta?.license !== 'Apache-2.0') {
      errors.push(`[Frontmatter] license must be "Apache-2.0", got "${meta?.license}"`);
    }
  }

  if (!fs.existsSync(path.join(skillDir, 'scripts', 'lookup.mjs')))
    errors.push('[Index] Missing offline lookup script');
  const openaiYamlPath = path.join(skillDir, 'agents', 'openai.yaml');
  if (!fs.existsSync(openaiYamlPath)) {
    errors.push('[AgentMetadata] Missing skills/modern-frontend-guidelines/agents/openai.yaml');
  } else {
    try {
      const agentMeta = parseYaml(fs.readFileSync(openaiYamlPath, 'utf8'));
      const prompt = agentMeta?.interface?.default_prompt ?? '';
      if (
        !/single-rule cards/i.test(prompt) ||
        !prompt.includes('T0–T3') ||
        !/Do not read the full dictionary or JSON router/i.test(prompt) ||
        !/必读正文/.test(prompt) ||
        !/node scripts\/lookup\.mjs --spec <ID>/.test(prompt) ||
        !/files.*downloads.*exports.*cross-request.*shared state.*concurrency.*out-of-order.*races.*non-idempotent.*receipts.*permissions.*security.*payments.*persistent writes/is.test(
          prompt.replace(/\s+/gu, ' ')
        ) ||
        !/requires T3 and must never downgrade to T2/i.test(prompt) ||
        /load only the matching domain reference slices/i.test(prompt)
      ) {
        errors.push('[AgentMetadata] Default prompt must use bounded card lookup and impact tiers');
      }
      if (
        typeof agentMeta?.interface?.display_name !== 'string' ||
        typeof agentMeta?.interface?.short_description !== 'string' ||
        typeof agentMeta?.interface?.default_prompt !== 'string'
      ) {
        errors.push('[AgentMetadata] agents/openai.yaml missing required interface fields');
      }
    } catch (error) {
      errors.push(
        `[AgentMetadata] Failed to parse agents/openai.yaml: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  // 校验 handbook 规则 1:1 覆盖（切片 01-10 无遗漏无重复 + 11-gate-dictionary 全量包含）
  if (!handbook.valid) {
    errors.push('[Handbook] Handbook validation failed before verifying skill references');
  } else {
    const expectedIds = new Set(handbook.data.rules.map((r) => r.metadata.id));
    const expectedMetadata = {
      version: handbook.data.handbookVersion,
      ruleCount: String(expectedIds.size),
      chapterCount: String(handbook.data.chapterMap.size)
    };
    for (const [field, value] of Object.entries(expectedMetadata)) {
      if (parsed.ok && parsed.meta?.metadata?.[field] !== value) {
        errors.push(`[Frontmatter] metadata.${field} must match handbook ("${value}")`);
      }
    }
    const workflowsPath = path.join(skillDir, 'workflows.md');
    if (!fs.existsSync(workflowsPath)) {
      errors.push('[Guidance] Missing workflows.md');
    } else {
      errors.push(
        ...validateSkillGuidance(skillText, fs.readFileSync(workflowsPath, 'utf8'), expectedIds)
      );
    }
    const refsDir = path.join(skillDir, 'references');
    if (!fs.existsSync(refsDir)) {
      errors.push('[References] Missing references/ directory inside skill');
    } else {
      const refFiles = fs
        .readdirSync(refsDir)
        .filter((f) => f.endsWith('.md'))
        .sort();
      const sliceFiles = refFiles.filter((f) => !f.startsWith('11-'));
      const seenInSlices = new Map();
      const anchorsInSlices = new Map();
      const sliceTexts = new Map();

      for (const fileName of sliceFiles) {
        const text = stripFencedCodeBlocks(fs.readFileSync(path.join(refsDir, fileName), 'utf8'));
        sliceTexts.set(fileName, text);
        const anchorRe = /^<a id="(fe-[a-z0-9]+-\d{3})"><\/a>$/gm;
        let anchorMatch;
        while ((anchorMatch = anchorRe.exec(text)) !== null) {
          const anchor = anchorMatch[1];
          if (
            !text.slice(anchorRe.lastIndex).trimStart().startsWith(`### ${anchor.toUpperCase()}【`)
          ) {
            errors.push(
              `[Anchors] ${fileName} #${anchor} must immediately precede its own heading`
            );
          }
          if (anchorsInSlices.has(anchor)) {
            errors.push(
              `[Anchors] Rule anchor ${anchor} duplicated across skill slices: ${anchorsInSlices.get(anchor)} and ${fileName}`
            );
          } else {
            anchorsInSlices.set(anchor, fileName);
          }
        }
        const headingRe = /^### (FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3})【/gm;
        let m;
        while ((m = headingRe.exec(text)) !== null) {
          const id = m[1];
          if (seenInSlices.has(id)) {
            errors.push(
              `[Coverage] Rule ${id} duplicated across skill slices: ${seenInSlices.get(id)} and ${fileName}`
            );
          } else {
            seenInSlices.set(id, fileName);
          }
        }
      }

      for (const id of expectedIds) {
        if (!seenInSlices.has(id)) {
          errors.push(`[Coverage] Formal rule ${id} missing from skill domain slices 01..10`);
        }
      }
      for (const id of seenInSlices.keys()) {
        if (!expectedIds.has(id)) {
          errors.push(`[Coverage] Unknown rule ${id} found in skill slice ${seenInSlices.get(id)}`);
        }
        const anchorFile = anchorsInSlices.get(id.toLowerCase());
        if (!anchorFile) {
          errors.push(`[Anchors] Rule ${id} is missing its explicit section anchor`);
        } else if (anchorFile !== seenInSlices.get(id)) {
          errors.push(
            `[Anchors] Rule ${id} anchor is in ${anchorFile}, expected ${seenInSlices.get(id)}`
          );
        }
      }
      for (const [anchor, fileName] of anchorsInSlices) {
        const id = anchor.toUpperCase();
        if (!seenInSlices.has(id)) {
          errors.push(`[Anchors] Unknown rule anchor ${anchor} found in ${fileName}`);
        }
      }

      const dictionaryRows = new Map();
      const dictPath = path.join(refsDir, '11-gate-dictionary.md');
      if (!fs.existsSync(dictPath)) {
        errors.push('[References] Missing 11-gate-dictionary.md');
      } else {
        const dictText = fs.readFileSync(dictPath, 'utf8');
        errors.push(...validateDictionaryTargets(dictText, seenInSlices));
        errors.push(...validateSkillAnchors(dictText, sliceTexts));
        for (const line of dictText.split('\n')) {
          const id = line.match(/^\|\s*`(FE-[A-Z][A-Z0-9]{1,11}-\d{3})`/)?.[1];
          if (id) dictionaryRows.set(id, line);
        }
      }

      errors.push(...validateSkillRouteTable(skillText, seenInSlices));

      const metadataById = new Map(handbook.data.rules.map((r) => [r.metadata.id, r.metadata]));
      const ruleCardsDir = path.join(skillDir, 'rules');
      if (!fs.existsSync(ruleCardsDir)) {
        errors.push('[RuleCards] Missing rules/ directory');
      } else {
        const cards = fs.readdirSync(ruleCardsDir).filter((file) => file.endsWith('.md'));
        const cardIds = new Set(cards.map((file) => file.slice(0, -3)));
        for (const id of expectedIds) {
          if (!cardIds.has(id)) errors.push(`[RuleCards] Missing single-rule card for ${id}`);
        }
        for (const id of cardIds) {
          if (!expectedIds.has(id)) errors.push(`[RuleCards] Unknown single-rule card ${id}`);
        }
        for (const card of cards) {
          const cardPath = path.join(ruleCardsDir, card);
          const cardText = fs.readFileSync(cardPath, 'utf8');
          const id = card.slice(0, -3);
          const meta = metadataById.get(id);
          if (meta)
            errors.push(
              ...validateRuleCard(
                cardText,
                meta,
                handbook.data.handbookVersion,
                seenInSlices.get(id)
              )
            );
        }
      }

      const routerPath = path.join(refsDir, '00-signal-router.json');
      if (!fs.existsSync(routerPath)) {
        errors.push('[Router] Missing references/00-signal-router.json');
      } else {
        try {
          const router = JSON.parse(fs.readFileSync(routerPath, 'utf8'));
          const routesById = new Map(router.rules.map((rule) => [rule.id, rule]));
          if (router.handbookVersion !== handbook.data.handbookVersion) {
            errors.push('[Router] handbookVersion does not match handbook');
          }
          if (
            !Array.isArray(router.rules) ||
            router.rules.length !== expectedIds.size ||
            router.totalRules !== expectedIds.size ||
            routesById.size !== expectedIds.size
          ) {
            errors.push('[Router] rule count does not match handbook');
          }
          for (const id of expectedIds) {
            const rule = routesById.get(id);
            if (!rule) {
              errors.push(`[Router] Missing rule ${id}`);
              continue;
            }
            if (rule.detailPath !== `../rules/${id}.md`) {
              errors.push(`[Router] ${id} must link to its single-rule card`);
            }
            if (rule.detailPathBase !== 'relative to references/00-signal-router.json') {
              errors.push(`[Router] ${id} must declare the detailPath base`);
            }
            errors.push(...validateRouterEntry(rule, metadataById.get(id), dictionaryRows.get(id)));
          }
        } catch (error) {
          errors.push(
            `[Router] Invalid JSON: ${error instanceof Error ? error.message : String(error)}`
          );
        }
      }

      // SKILL.md 必须索引所有生成的 references/*.md
      for (const fileName of refFiles) {
        if (!skillText.includes(`references/${fileName}`)) {
          errors.push(`[Index] SKILL.md does not reference references/${fileName}`);
        }
      }
    }
  }

  // 独立离线隔离验证：把整个 Skill 目录复制到仓库外部临时目录，确认全部链接自包含且有效
  const isolatedRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-skill-offline-'));
  try {
    const isolatedSkillDir = path.join(isolatedRoot, skillName);
    fs.cpSync(skillDir, isolatedSkillDir, { recursive: true });
    checkInternalLinksInSkillDir(isolatedSkillDir, errors);
  } finally {
    fs.rmSync(isolatedRoot, { recursive: true, force: true });
  }

  return {
    ok: errors.length === 0,
    errors,
    skillName,
    isolatedOfflineCheckPassed: errors.length === 0
  };
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const extraArgs = process.argv.slice(2);
  if (extraArgs.length > 0) {
    console.error(`Unknown CLI argument(s): ${extraArgs.join(' ')}. Usage: npm run verify:skills`);
    process.exit(1);
  }
  const result = verifySkills(repoRoot);
  if (!result.ok) {
    console.error(`Skill verification FAILED with ${result.errors.length} error(s):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `✓ Verified standalone offline skill "${result.skillName}" (frontmatter, bilingual task references, 1:1 rule coverage, isolated temp-dir link integrity).`
  );
}
