import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { validateRuleIdReferencesInMarkdown } from './lib/repo-checker.mjs';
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
  const zh = promptReferences('zh');
  const en = promptReferences('en');
  if (zh.length !== en.length || zh.some((ids, index) => ids !== en[index])) {
    errors.push('[Guidance] workflows.md language sections disagree on tasks or rule IDs');
  }
  return errors;
}

export function validateDictionaryTargets(dictText, seenInSlices) {
  const errors = [];
  const seen = new Set();
  for (const line of dictText.split(/\r?\n/)) {
    const id = line.match(/^\|\s*`(FE-[A-Z][A-Z0-9]{1,11}-\d{3})`\s*\|/)?.[1];
    if (!id) continue;
    const fileName = seenInSlices.get(id);
    const expectedTarget = fileName ? `${fileName}#${id.toLowerCase()}` : '';
    if (!fileName || !line.includes(`](${expectedTarget})`)) {
      errors.push(`[Dictionary] ${id} must link to the slice containing its rule heading`);
    }
    if (seen.has(id)) errors.push(`[Dictionary] Duplicate entry for ${id}`);
    seen.add(id);
  }
  for (const id of seenInSlices.keys()) {
    if (!seen.has(id)) errors.push(`[Dictionary] Missing row for ${id}`);
  }
  return errors;
}

export function validateSkillRouteTable(skillText, seenInSlices) {
  const errors = [];
  const routeLines = skillText
    .split(/\r?\n/)
    .filter((line) => line.startsWith('|') && /`FE-[A-Z][A-Z0-9]{1,11}-\d{3}`/.test(line));

  for (const line of routeLines) {
    const ids = [...line.matchAll(/`(FE-[A-Z][A-Z0-9]{1,11}-\d{3})`/g)].map((match) => match[1]);
    const linkedFiles = new Set(
      [...line.matchAll(/\]\(references\/([^)#]+)(?:#[^)]+)?\)/g)].map((match) => match[1])
    );
    for (const id of ids) {
      const expectedFile = seenInSlices.get(id);
      if (!expectedFile) {
        errors.push(`[RouteTable] ${id} is not present in the skill domain slices`);
      } else if (!linkedFiles.has(expectedFile)) {
        errors.push(`[RouteTable] ${id} must link to its skill slice ${expectedFile}`);
      }
    }
  }

  return errors;
}

function checkInternalLinksInSkillDir(skillDir, errors) {
  const canonicalRoot = path.resolve(skillDir);
  const mdFiles = listMarkdownFiles(canonicalRoot, canonicalRoot);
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
      if (!fs.existsSync(resolved)) {
        errors.push(`[BrokenLink] ${file.rel} links to missing internal target: "${rawTarget}"`);
      }
    }
  }
}

export function verifySkills(rootDir = repoRoot) {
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

  const openaiYamlPath = path.join(skillDir, 'agents', 'openai.yaml');
  if (!fs.existsSync(openaiYamlPath)) {
    errors.push('[AgentMetadata] Missing skills/modern-frontend-guidelines/agents/openai.yaml');
  } else {
    try {
      const agentMeta = parseYaml(fs.readFileSync(openaiYamlPath, 'utf8'));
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
  const handbook = validateHandbook(rootDir);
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

      for (const fileName of sliceFiles) {
        const text = fs.readFileSync(path.join(refsDir, fileName), 'utf8');
        const anchorRe = /^<a id="(fe-[a-z0-9]+-\d{3})"><\/a>$/gm;
        let anchorMatch;
        while ((anchorMatch = anchorRe.exec(text)) !== null) {
          const anchor = anchorMatch[1];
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

      const dictPath = path.join(refsDir, '11-gate-dictionary.md');
      if (!fs.existsSync(dictPath)) {
        errors.push('[References] Missing 11-gate-dictionary.md');
      } else {
        const dictText = fs.readFileSync(dictPath, 'utf8');
        errors.push(...validateDictionaryTargets(dictText, seenInSlices));
        for (const id of expectedIds) {
          if (!dictText.includes(`\`${id}\``)) {
            errors.push(`[Coverage] Formal rule ${id} missing from 11-gate-dictionary.md`);
          }
        }
      }

      errors.push(...validateSkillRouteTable(skillText, seenInSlices));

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
