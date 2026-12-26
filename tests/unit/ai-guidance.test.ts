import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadHandbook } from '../../scripts/lib/handbook-loader.mjs';
import { FORMAL_AI_RULE_TEMPLATES, validateAiTemplates } from '../../scripts/lib/repo-checker.mjs';
import {
  validateDictionaryTargets,
  validateSkillGuidance,
  validateSkillRouteTable
} from '../../scripts/verify-skills.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = (rel: string) =>
  fs.readFileSync(path.join(root, rel), 'utf8').replaceAll('\r\n', '\n');
const ids = new Set(loadHandbook(root).parsedRules.map((rule) => rule.metadata.id));
const skill = read('skills/modern-frontend-guidelines/SKILL.md');
const prompts = read('skills/modern-frontend-guidelines/workflows.md');
const skillSlices = new Map<string, string>();
for (const file of fs.readdirSync(
  path.join(root, 'skills/modern-frontend-guidelines/references')
)) {
  if (!/^\d\d-.*\.md$/.test(file) || file.startsWith('11-')) continue;
  const text = read(`skills/modern-frontend-guidelines/references/${file}`);
  for (const match of text.matchAll(/^### (FE-[A-Z][A-Z0-9]{1,11}-\d{3})/gm)) {
    const id = match[1];
    if (id) skillSlices.set(id, file);
  }
}

describe('AI project instructions', () => {
  it('keeps shared instructions consistent across hosts and rule IDs consistent across languages', () => {
    // Host titles and Cursor frontmatter are intentionally different.
    const body = (file: string) =>
      read(file)
        .replace(/^[\s\S]*?^# [^\n]+\n/m, '')
        .trim();
    const zh = body('ai/AGENTS.md');
    const en = body('ai/AGENTS.en.md');
    expect(zh).toContain('审核默认只读');
    expect(en).toContain('read-only by default');
    const refs = (text: string) => new Set(text.match(/\bFE-[A-Z][A-Z0-9]{1,11}-\d{3}\b/g));
    expect(refs(en)).toEqual(refs(zh));
    for (const file of FORMAL_AI_RULE_TEMPLATES) {
      const english = file.includes('.en.') || file.endsWith('copilot-instructions.md');
      expect(body(file), file).toBe(english ? en : zh);
    }
  });

  it('requires every adapter even if other templates have identical instructions', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-ai-'));
    try {
      const validate = () => {
        const errors: string[] = [];
        validateAiTemplates(tmp, ids, { usedGit: false, visibleSet: new Set() }, (error: string) =>
          errors.push(error)
        );
        return errors;
      };
      fs.cpSync(path.join(root, 'ai'), path.join(tmp, 'ai'), { recursive: true });
      expect(validate()).toEqual([]);
      for (const file of FORMAL_AI_RULE_TEMPLATES) {
        fs.unlinkSync(path.join(tmp, file));
        expect(validate()).toEqual([expect.stringContaining(file)]);
        fs.copyFileSync(path.join(root, file), path.join(tmp, file));
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('standalone instructions and task prompts', () => {
  it('keeps every selected rule linked to the slice that contains its rule heading', () => {
    expect(validateSkillRouteTable(skill, skillSlices)).toEqual([]);

    const wrongSlice = skill.replaceAll(
      'references/05-ssr-meta-frameworks.md#fe-ssr-003',
      'references/04-vue-angular-svelte.md#fe-ssr-003'
    );
    expect(validateSkillRouteTable(wrongSlice, skillSlices)).toContainEqual(
      expect.stringContaining('FE-SSR-003')
    );
  });

  it('follows the stale-response example offline and rejects a link to an unrelated existing slice', () => {
    const entries = new Map([
      ['FE-ASYNC-001', '06-api-async.md'],
      ['FE-TEST-001', '10-testing-ai-gates.md']
    ]);
    const dir = 'skills/modern-frontend-guidelines/references/';
    const rows = read(dir + '11-gate-dictionary.md')
      .split('\n')
      .filter((line) => [...entries.keys()].some((id) => line.includes(id)))
      .join('\n');
    expect(validateDictionaryTargets(rows, entries)).toEqual([]);
    for (const [id, file] of entries) {
      expect(read(dir + file)).toContain('### ' + id + '【');
      expect(read(dir + file)).toContain(`<a id="${id.toLowerCase()}"></a>`);
    }
    const redirected = rows.replace(
      '(06-api-async.md#fe-async-001)',
      '(10-testing-ai-gates.md#fe-async-001)'
    );
    expect(validateDictionaryTargets(redirected, entries)).toEqual([
      expect.stringContaining('FE-ASYNC-001')
    ]);
  });

  it('pairs the site regions with the offline prompts and keeps reviews read-only', () => {
    expect(validateSkillGuidance(skill, prompts, ids)).toEqual([]);
    expect(read('site/ai-and-skills.md')).toContain(
      '@include: ../skills/modern-frontend-guidelines/workflows.md#zh'
    );
    expect(read('site/en/ai.md')).toContain(
      '@include: ../../skills/modern-frontend-guidelines/workflows.md#en'
    );
    for (const heading of [
      '代码独立审核',
      'UI 与交互审核',
      '接口一致性审核',
      '发布前检查',
      'Independent code review',
      'UI and interaction review',
      'API consistency review',
      'Check release readiness'
    ]) {
      const quote = prompts
        .split('### ' + heading + '\n')[1]
        ?.trimStart()
        .split('\n')[0];
      expect(quote, heading).toMatch(/^> .*(?:只读|read-only)/);
    }
  });

  it('rejects stale rule IDs even when both translations match', () => {
    const bad = prompts.replaceAll('FE-AGT-001', 'FE-AGT-999');
    expect(validateSkillGuidance(skill, bad, ids)).toContainEqual(
      expect.stringMatching(/workflows\.md:\d+ .*FE-AGT-999/)
    );
    expect(
      validateSkillGuidance(skill.replace('FE-REACT-002', 'FE-REACT-999'), prompts, ids)
    ).toContainEqual(expect.stringMatching(/SKILL\.md:\d+ .*FE-REACT-999/));
  });

  it('rejects a missing offline entry, a missing language region and drift to a valid but unrelated rule', () => {
    expect(
      validateSkillGuidance(skill.replaceAll('workflows.md', 'unknown.md'), prompts, ids)
    ).toContainEqual(expect.stringContaining('[Index]'));
    expect(
      validateSkillGuidance(skill, prompts.replace('<!-- #region en -->', ''), ids)
    ).toContainEqual(expect.stringContaining('missing or empty en'));
    expect(
      validateSkillGuidance(skill, prompts.replace('FE-AGT-001', 'FE-CSS-001'), ids)
    ).toContainEqual(expect.stringContaining('language sections disagree'));
  });
});
