import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { codeSignals } from '../../scripts/lib/generator-core.mjs';
import { loadHandbook } from '../../scripts/lib/handbook-loader.mjs';
import { FORMAL_AI_RULE_TEMPLATES, validateAiTemplates } from '../../scripts/lib/repo-checker.mjs';
import {
  validateDictionaryTargets,
  validateRuleCard,
  validateDownstreamTemplates,
  validateSkillAnchors,
  validateSkillGuidance,
  validateSkillRouteTable
} from '../../scripts/verify-skills.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = (rel: string) =>
  fs.readFileSync(path.join(root, rel), 'utf8').replaceAll('\r\n', '\n');
const { chaptersRegistry, parsedRules } = loadHandbook(root);
const rules = parsedRules as unknown as Array<{
  metadata: { id: string; level: string };
  sections: { specification: string };
}>;
const ids = new Set(rules.map((rule) => rule.metadata.id));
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

describe('impact and mandatory rule coverage', () => {
  const dir = 'skills/modern-frontend-guidelines/';
  const card = (id: string) => read(dir + 'rules/' + id + '.md');
  const spec = (id: string) =>
    execFileSync(process.execPath, [path.join(root, dir, 'scripts/lookup.mjs'), '--spec', id], {
      encoding: 'utf8',
      cwd: os.tmpdir(),
      stdio: 'pipe'
    });
  it('checks the highest impact before UI work in both languages on every entry path', () => {
    const zh = [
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
    ];
    const en = [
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
    const intro = skill.split(/^## /m)[0]!;
    for (const term of [...zh, ...en]) {
      expect(intro, term).toContain(term);
      expect(validateSkillGuidance(skill.replace(term, '_'), prompts, ids), term).toContainEqual(
        expect.stringContaining('T3')
      );
    }
    for (const file of FORMAL_AI_RULE_TEMPLATES) {
      const english = file.includes('.en.') || file.endsWith('copilot-instructions.md');
      const original = read(file);
      const body = original.split(/^## /m)[0]!;
      for (const term of english ? en : zh) {
        expect(body, file).toContain(term);
        expect(
          validateDownstreamTemplates({ [file]: original.replace(term, '_') }),
          file
        ).toContainEqual(expect.stringContaining('T3'));
      }
      expect(
        validateDownstreamTemplates({ [file]: original.replace('必读正文', '可选正文') }),
        file
      ).toContainEqual(expect.stringContaining('必读正文'));
    }
    expect(
      validateSkillGuidance(skill.replaceAll('必读正文', '可选正文'), prompts, ids)
    ).toContainEqual(expect.stringContaining('必读正文'));
  });

  it('keeps the main skill entry within the compact cold-start budget', () => {
    expect(Buffer.byteLength(skill, 'utf8')).toBeLessThanOrEqual(15_360);
    expect(skill).toContain('边界不清时升级，保留项目门禁。');
  });

  it('rejects damaged lookup examples and stale default entry prompts', () => {
    expect(
      validateSkillGuidance(
        skill.replace('node scripts/lookup.mjs setInterval', 'ode scripts/lookup.mjs setInterval'),
        prompts,
        ids
      )
    ).toContainEqual(expect.stringContaining('lookup'));
    const openai = read('skills/modern-frontend-guidelines/agents/openai.yaml');
    expect(openai).toContain('node scripts/lookup.mjs --spec <ID>');
    expect(openai).toContain('requires T3');
    expect(openai).toContain('never downgrade to T2');
    expect(openai).toContain('必读正文');
  });

  it('includes all batch reconciliation obligations even if the reader only opens the card', () => {
    const batch = card('FE-API-006');
    expect(batch).toContain('汇总数必须能对上原提交数');
    expect(batch).toContain('刷新后仍应能依任务标识查到结果');
    expect(batch).toContain('不得归入可盲重试的失败项');
    expect(batch).not.toContain('必读正文');
  });
  it('marks incomplete recommendation and reference excerpts without flagging complete short bodies', () => {
    const incompleteRecommendation = card('FE-ARCH-001');
    expect(incompleteRecommendation).toContain('**摘录未收全**');
    expect(incompleteRecommendation).toContain('打开[FE-ARCH-001 原条款]');

    const completeRecommendation = card('FE-CMP-004');
    expect(completeRecommendation).toContain('## 正文规定');
    expect(completeRecommendation).not.toContain('摘录未收全');

    const incompleteReference = card('FE-PERF-002');
    expect(incompleteReference).toContain('**摘录未收全**');
  });

  it('keeps one source link per card and extracts incomplete recommendations and references', () => {
    for (const { metadata, sections } of rules) {
      const { id, level } = metadata;
      const text = card(id);
      expect(text.match(/\]\(\.\.\/references\/[^)]+\)/g), id).toEqual([
        `](../references/${skillSlices.get(id)}#${id.toLowerCase()})`
      ]);
      if (level !== '强制' && text.includes('**摘录未收全**')) {
        expect(spec(id).trim(), id).toBe(sections.specification.trim());
      }
    }
  }, 15000);

  it('covers every mandatory specification inline or requires its exact bounded extraction', () => {
    for (const { metadata, sections } of rules) {
      if (metadata.level !== '强制') continue;
      const id = metadata.id;
      const text = card(id);
      const body = sections.specification.trim();
      const marked = text.includes('**必读正文**');
      expect(marked, id).toBe(!text.includes(body));
      if (marked) {
        expect(text.indexOf('**必读正文**'), id).toBeLessThan(text.indexOf('## 验证方法'));
        expect(text, id).toContain('执行或审核前必须提取');
        expect(text, id).toContain('node scripts/lookup.mjs --spec ' + id);
        expect(spec(id).trim(), id).toBe(body);
      }
    }
  }, 15000);
  it('keeps nested error classes and excludes examples and adjacent rules', () => {
    const api = spec('FE-API-001');
    expect(api).toContain('body-read');
    expect(api).toContain('invalid-json');
    expect(api).not.toContain('#### 原因与典型错误后果');
    expect(api).not.toContain('### FE-API-002');
    expect(card('FE-API-001')).toContain('另有列表要求');
    for (const invalid of ['../SKILL', 'FE-API-999', 'FE-API-001 extra', '']) {
      expect(() => spec(invalid)).toThrow();
    }
  });
});

describe('standalone instructions and task prompts', () => {
  it('rejects swapped labels, a wrong same-chapter anchor, local paths and oversized cards', () => {
    const swapped = skill
      .replace('rules/FE-API-001.md', 'rules/tmp.md')
      .replace('rules/FE-API-002.md', 'rules/FE-API-001.md')
      .replace('rules/tmp.md', 'rules/FE-API-002.md');
    expect(validateSkillRouteTable(swapped, skillSlices)).toContainEqual(
      expect.stringContaining('FE-API-001')
    );
    const card = read('skills/modern-frontend-guidelines/rules/FE-API-001.md');
    const check = (text: string) =>
      validateRuleCard(
        text,
        { id: 'FE-API-001', level: '强制' },
        chaptersRegistry.handbookVersion,
        '06-api-async.md'
      );
    expect(check(card)).toEqual([]);
    expect(check(card.replace('#fe-api-001', '#fe-api-002'))).toContainEqual(
      expect.stringContaining('anchor')
    );
    expect(check(card + '\nRule Explorer index.json')).toContainEqual(
      expect.stringContaining('repository-specific')
    );
    expect(check(card + '验'.repeat(1400))).toContainEqual(expect.stringContaining('4096'));
  });
  it('finds the relevant rule via both offline entry points and bounds output', () => {
    const dict = read('skills/modern-frontend-guidelines/references/11-gate-dictionary.md').split(
      '\n'
    );
    const lookup = (query: string) =>
      execFileSync(
        process.execPath,
        [path.join(root, 'skills/modern-frontend-guidelines/scripts/lookup.mjs'), query],
        { encoding: 'utf8', cwd: os.tmpdir() }
      );
    const lookupTerms = (...queries: string[]) =>
      execFileSync(
        process.execPath,
        [path.join(root, 'skills/modern-frontend-guidelines/scripts/lookup.mjs'), ...queries],
        { encoding: 'utf8', cwd: os.tmpdir() }
      );
    for (const [query, id] of [
      ['setInterval', 'FE-PERF-003'],
      ['addEventListener', 'FE-PERF-003'],
      ['URL.createObjectURL', 'FE-API-008'],
      ['createObjectURL', 'FE-API-008'],
      ['revokeObjectURL', 'FE-API-008'],
      ['tabindex', 'FE-A11Y-001'],
      ['Escape', 'FE-A11Y-001'],
      ['aria-modal', 'FE-A11Y-001'],
      ['useEffect', 'FE-REACT-003'],
      ['v-html', 'FE-SEC-001'],
      ['onWatcherCleanup', 'FE-VUE-002'],
      ['Content-Type', 'FE-API-001']
    ] as const) {
      expect(dict.find((line) => line.includes('rules/' + id + '.md'))).toContain(query);
      expect(lookup(query)).toContain('rules/' + id + '.md');
    }
    expect(lookup('URL.createObjectURL')).not.toContain('FE-PERF-005');
    expect(lookupTerms('Next.js', 'fetch')).toContain('rules/FE-SSR-002.md');
    expect(lookupTerms('Next.js', 'fetch')).not.toContain('rules/FE-SSR-003.md');
    expect(lookupTerms('Next.js', 'useEffect')).toContain('rules/FE-REACT-002.md');
    expect(lookupTerms('Next.js', 'useEffect')).not.toContain('rules/FE-VUE-002.md');
    expect(lookupTerms('Nuxt', 'watch')).toContain('rules/FE-VUE-002.md');
    expect(lookupTerms('Nuxt', 'watch')).not.toContain('rules/FE-REACT-002.md');
    expect(lookupTerms('Vue3', 'watch')).toContain('rules/FE-VUE-002.md');
    expect(lookupTerms('Vue3', 'watch')).not.toContain('rules/FE-ANG-');
    expect(lookupTerms('React18', 'useEffect')).toContain('rules/FE-REACT-002.md');
    expect(lookupTerms('React18', 'useEffect')).not.toContain('rules/FE-VUE-002.md');
    expect(lookupTerms('SvelteKit', 'fetch')).toContain('rules/FE-SSR-004.md');
    expect(lookupTerms('SvelteKit', 'fetch')).not.toContain('rules/FE-SSR-003.md');
    expect(lookupTerms('SvelteKit', '$state')).toContain('rules/FE-SVELTE-001.md');
    expect(lookupTerms('next', 'request')).not.toContain('rules/FE-SSR-002.md');
    expect(lookup('行索引错位').split('\n')[0]).toContain('rules/FE-CMP-003.md');
    // Short generic terms must not hit keyboard/noUncheckedIndexedAccess noise.
    expect(lookup('key').split('\n').slice(0, 2).join('\n')).toContain('rules/FE-CMP-003.md');
    expect(lookup('key')).not.toContain('rules/FE-CSS-007.md');
    expect(lookupTerms('key', 'index').split('\n').slice(0, 2).join('\n')).toContain(
      'rules/FE-CMP-003.md'
    );
    expect(
      lookupTerms('props', '草稿', 'defineModel').split('\n').slice(0, 3).join('\n')
    ).toContain('rules/FE-CMP-004.md');
    expect(
      lookup('a')
        .trim()
        .split('\n')
        .filter((line) => line.startsWith('rules/'))
    ).toHaveLength(6);
    expect(lookup('missing-signal-zz')).toContain('No matches');
    // Natural symptom synonyms route to their rules.
    expect(lookup('登录过期')).toContain('rules/FE-API-005.md');
    expect(lookup('筛选条件')).toContain('rules/FE-API-003.md');
    expect(lookup('页面跳动')).toContain('rules/FE-PERF-002.md');
    expect(lookup('布局偏移')).toContain('rules/FE-PERF-002.md');
    expect(lookup('打字卡')).toContain('rules/FE-PERF-005.md');
    expect(lookup('背景滚动')).toContain('rules/FE-A11Y-008.md');
    expect(lookup('旧结果覆盖')).toContain('rules/FE-ASYNC-001.md');
    expect(lookup('滚动位置恢复')).toContain('rules/FE-UX-009.md');
    // A whole quoted sentence falls back to contained signals instead of empty.
    const sentence = lookup('用户登录过期了，旧结果覆盖了新结果，页面跳动也很明显');
    expect(sentence).toContain('Sentence query');
    expect(sentence).toContain('rules/FE-API-005.md');
    expect(sentence).toContain('rules/FE-ASYNC-001.md');
    // Without an explicit framework, generic rules outrank framework-scoped ones.
    const genericFirst = lookup('清理').split('\n')[0] ?? '';
    expect(genericFirst).not.toMatch(/FE-(REACT|VUE|ANG|SVELTE)-/u);
    // Generic nouns are capped: the specific context term decides the top card,
    // while the generic noun alone still finds its own rule first.
    expect(lookupTerms('图片', 'alt').split('\n')[0]).toContain('rules/FE-HTML-004.md');
    expect(lookup('图片').split('\n')[0]).toContain('rules/FE-PERF-004.md');
    expect(lookupTerms('overflow', '浮层').split('\n')[0]).toContain('rules/FE-CSS-005.md');
    expect(lookup('overflow').split('\n')[0]).toContain('rules/FE-CSS-004.md');
    // 翻页 only ranks API-003 high with a cursor/filter companion; with a
    // scroll-restoration symptom the UX rule wins instead.
    expect(lookupTerms('翻页', '游标').split('\n')[0]).toContain('rules/FE-API-003.md');
    expect(lookupTerms('翻页', '筛选').split('\n')[0]).toContain('rules/FE-API-003.md');
    expect(lookupTerms('翻页', '位置丢了').split('\n')[0]).toContain('rules/FE-UX-009.md');
    // 覆盖 alone is demoted to a weak partial hint; a specific companion decides.
    expect(lookupTerms('旧结果', '覆盖').split('\n')[0]).toContain('rules/FE-ASYNC-001.md');
  }, 60_000);

  it('maps split-rule code signals to the new rules without orphaning the parents', () => {
    const signals = codeSignals as Record<string, string[]>;
    expect(signals['FE-ANG-006']).toEqual(
      expect.arrayContaining(['strictTemplates', 'strictInjectionParameters'])
    );
    expect(signals['FE-REACT-007']).toEqual(
      expect.arrayContaining(['useEffect', 'exhaustive-deps', 'cleanup'])
    );
    expect(signals['FE-SSR-008']).toEqual(
      expect.arrayContaining(['hydrateRoot', 'Math.random', 'Date.now'])
    );
    expect(signals['FE-JS-008']).toEqual(expect.arrayContaining(['==', 'eqeqeq']));
    expect(signals['FE-JS-009']).toEqual(
      expect.arrayContaining(['Promise.all', 'Promise.allSettled'])
    );
    expect(signals['FE-SEC-008']).toEqual(expect.arrayContaining(['target="_blank"', 'noopener']));
    expect(signals['FE-SEC-009']).toEqual(expect.arrayContaining(['Authorization', '[REDACTED]']));
    expect(signals['FE-A11Y-009']).toEqual(expect.arrayContaining(['prefers-reduced-motion']));
    expect(signals['FE-CSS-008']).toEqual(expect.arrayContaining(['!important', '@layer']));
    expect(signals['FE-UX-009']).toEqual(expect.arrayContaining(['scrollRestoration']));
    // Parents keep the signals that are still theirs, so they stay findable:
    // useEffect belongs to all three React rules, while strictTemplates and
    // hydrateRoot moved to the split rules that now own those obligations.
    expect(signals['FE-REACT-002']).toContain('useEffect');
    expect(signals['FE-REACT-003']).toContain('useEffect');
    expect(signals['FE-ANG-002']).toContain('DestroyRef');
    expect(signals['FE-ANG-002']).not.toContain('strictTemplates');
    expect(signals['FE-SSR-001']).toContain('SSR');
    expect(signals['FE-SSR-001']).not.toContain('hydrateRoot');
  });

  it('rejects downstream templates that route by slices first or require every check', () => {
    const current = read('ai/AGENTS.md');
    const english = read('ai/AGENTS.en.md');
    expect(
      validateDownstreamTemplates({ 'ai/AGENTS.md': current, 'ai/AGENTS.en.md': english })
    ).toEqual([]);
    expect(
      validateDownstreamTemplates({
        'ai/AGENTS.md': current.replace('单条规则卡', '章节切片'),
        'ai/AGENTS.en.md': english.replace('single-rule cards', 'domain slices')
      })
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining('stale slice-first routing guidance'),
        expect.stringContaining('stale slice-first routing guidance')
      ])
    );
    expect(
      validateDownstreamTemplates({
        'ai/AGENTS.md': current.replace('不要求每轮跑完所有检查', '必须跑完所有检查'),
        'ai/AGENTS.en.md': english.replace(
          'Do not require every check on every task.',
          'Run every check each time.'
        )
      })
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining('stale all-checks delivery guidance'),
        expect.stringContaining('stale all-checks delivery guidance')
      ])
    );
  });
  it('keeps every example linked to the card for its rule', () => {
    expect(validateSkillRouteTable(skill, skillSlices)).toEqual([]);

    const missingCard = skill.replace('rules/FE-SSR-003.md', 'rules/FE-SSR-999.md');
    expect(validateSkillRouteTable(missingCard, skillSlices)).toContainEqual(
      expect.stringContaining('FE-SSR-003')
    );
  });

  it('provides an offline signal index with version scopes and single-rule targets', () => {
    const router = JSON.parse(
      read('skills/modern-frontend-guidelines/references/00-signal-router.json')
    ) as {
      handbookVersion: string;
      totalRules: number;
      rules: Array<{
        id: string;
        titleZh: string;
        level: string;
        codeSignals: string[];
        keywordsZh: string[];
        keywordsEn: string[];
        scope: {
          hosts: string[];
          phases: string[];
          languages: string[];
          frameworks: Array<{ name: string; version?: string }>;
          metaFrameworks: Array<{ name: string; version?: string }>;
          scenarios: string[];
        };
        detailPath: string;
        detailPathBase: string;
      }>;
    };
    expect(router.handbookVersion).toBe(chaptersRegistry.handbookVersion);
    expect(router.totalRules).toBe(ids.size);
    expect(router.rules).toHaveLength(ids.size);
    expect(new Set(router.rules.map((rule) => rule.id))).toEqual(ids);
    for (const rule of router.rules) {
      expect(rule.keywordsZh.length + rule.keywordsEn.length).toBeGreaterThan(0);
      expect(rule.scope.hosts.length).toBeGreaterThan(0);
      expect(rule.scope.phases.length).toBeGreaterThan(0);
      expect(rule.scope.languages.length).toBeGreaterThan(0);
      expect(rule.scope.scenarios.length).toBeGreaterThan(0);
      expect(rule.detailPath).toBe(`../rules/${rule.id}.md`);
      expect(rule.detailPathBase).toBe('relative to references/00-signal-router.json');
      expect(rule.titleZh).toMatch(/\S/);
      expect(['强制', '推荐', '参考']).toContain(rule.level);
    }
    expect(router.rules.find((rule) => rule.id === 'FE-SSR-003')?.scope.metaFrameworks).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Nuxt', version: '4.x' })])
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
    const dictionary = read(dir + '11-gate-dictionary.md');
    expect(validateDictionaryTargets(rows, entries)).toEqual([]);
    const slices = new Map([
      ['06-api-async.md', read(dir + '06-api-async.md')],
      ['10-testing-ai-gates.md', read(dir + '10-testing-ai-gates.md')]
    ]);
    expect(validateSkillAnchors(rows, slices)).toEqual([]);
    for (const [id, file] of entries) {
      expect(read(dir + file)).toContain('### ' + id + '【');
      expect(read(dir + file)).toContain(`<a id="${id.toLowerCase()}"></a>`);
    }
    const redirected = rows.replace('(../rules/FE-ASYNC-001.md)', '(../rules/FE-TEST-001.md)');
    expect(validateDictionaryTargets(redirected, entries)).toEqual([
      expect.stringContaining('FE-ASYNC-001')
    ]);
    expect(
      validateSkillAnchors(
        '| `FE-ASYNC-001` | [slice](../references/06-api-async.md#fe-api-001) |',
        slices
      )
    ).toContainEqual(expect.stringContaining('#fe-api-001'));
    expect(
      validateSkillAnchors('[FE-ASYNC-001](../references/missing.md#fe-async-001)', slices)
    ).toContainEqual(expect.stringContaining('missing skill slice'));
    expect(dictionary).toContain('[单条卡片](../rules/FE-ASYNC-001.md)');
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

  it('keeps workflow loading optional for existing tasks in both languages', () => {
    for (const token of ['不要整读 `workflows.md`', 'Skip workflows.md']) {
      expect(validateSkillGuidance(skill.replace(token, ''), prompts, ids)).toContainEqual(
        expect.stringContaining('[Guidance]')
      );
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
