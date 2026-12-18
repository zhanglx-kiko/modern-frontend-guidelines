import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseRuleIndexDocument } from '../../examples/rule-explorer/src/contracts.js';
import { filterRules, normalizeRuleIdQuery } from '../../examples/rule-explorer/src/search.js';
import { validateHandbook } from '../../scripts/lib/rule-validator.mjs';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const handbookCheck = validateHandbook(repoRoot, { checkFileRefs: false });
if (!handbookCheck.valid || !handbookCheck.data) {
  throw new Error(
    `Handbook SSoT invalid before running search tests: ${JSON.stringify(handbookCheck.errors)}`
  );
}
const expectedRules = handbookCheck.data.rules.map(
  (r: { metadata: { id: string; level: '强制' | '推荐' | '参考'; chapter: string } }) => ({
    id: r.metadata.id,
    level: r.metadata.level,
    chapter: r.metadata.chapter
  })
);
const expectedLevelCounts = { 强制: 0, 推荐: 0, 参考: 0 };
for (const r of expectedRules) {
  expectedLevelCounts[r.level] += 1;
}

const indexDoc = parseRuleIndexDocument(
  JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'generated/explorer/index.json'), 'utf8')
  ) as unknown
);

// 保留首批 11 条核心锚点规则的显式断言，避免仅靠动态自我比对形成虚假通过
const CORE_ANCHOR_RULE_IDS = [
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
] as const;

describe('Rule Explorer search and filter semantics', () => {
  it('normalizes rule ID queries by ignoring case, hyphens, and surrounding whitespace', () => {
    expect(normalizeRuleIdQuery(' FE-HTML-001 ')).toBe('fehtml001');
    expect(normalizeRuleIdQuery('fe-a11y-002')).toBe('fea11y002');
    expect(normalizeRuleIdQuery('FEASYNC001')).toBe('feasync001');
  });

  it('finds every formal rule declared in handbook/ by full ID and compact ID without hyphens', () => {
    const actualIds = indexDoc.rules.map((r) => r.id).sort();
    const handbookIds = expectedRules.map((r: { id: string }) => r.id).sort();
    expect(actualIds).toEqual(handbookIds);
    for (const anchorId of CORE_ANCHOR_RULE_IDS) {
      expect(actualIds).toContain(anchorId);
    }

    for (const ruleId of handbookIds) {
      const fullHits = filterRules(indexDoc.rules, ruleId, 'ALL');
      expect(fullHits[0]?.id).toBe(ruleId);

      const lowerHits = filterRules(indexDoc.rules, ruleId.toLowerCase(), 'ALL');
      expect(lowerHits[0]?.id).toBe(ruleId);

      const compactId = ruleId.replace(/-/g, '').toLowerCase();
      const compactHits = filterRules(indexDoc.rules, compactId, 'ALL');
      expect(compactHits[0]?.id).toBe(ruleId);
    }
  });

  it('supports Chinese and English keyword search', () => {
    expect(filterRules(indexDoc.rules, '按钮类型', 'ALL').map((r) => r.id)).toContain(
      'FE-HTML-001'
    );
    expect(filterRules(indexDoc.rules, '过期异步', 'ALL').map((r) => r.id)).toContain(
      'FE-ASYNC-001'
    );
    expect(filterRules(indexDoc.rules, '辅助技术', 'ALL').map((r) => r.id)).toContain(
      'FE-A11Y-002'
    );
    expect(filterRules(indexDoc.rules, 'floating promises', 'ALL').map((r) => r.id)).toContain(
      'FE-TS-001'
    );
    expect(filterRules(indexDoc.rules, 'status messages', 'ALL').map((r) => r.id)).toContain(
      'FE-A11Y-002'
    );
    expect(filterRules(indexDoc.rules, 'deferred', 'ALL').map((r) => r.id)).toContain(
      'FE-TEST-001'
    );
  });

  it('filters by constraint level and applies AND semantics for combined query + level', () => {
    expect(filterRules(indexDoc.rules, '', 'ALL')).toHaveLength(expectedRules.length);
    expect(filterRules(indexDoc.rules, '', '强制')).toHaveLength(expectedLevelCounts['强制']);
    expect(filterRules(indexDoc.rules, '', '推荐')).toHaveLength(expectedLevelCounts['推荐']);
    expect(filterRules(indexDoc.rules, '', '参考')).toHaveLength(expectedLevelCounts['参考']);

    const asyncMandatory = filterRules(indexDoc.rules, '异步', '强制').map((r) => r.id);
    expect(asyncMandatory).toContain('FE-ASYNC-001');
    expect(asyncMandatory).not.toContain('FE-TEST-001');

    const asyncReference = filterRules(indexDoc.rules, '异步', '参考').map((r) => r.id);
    expect(asyncReference).toContain('FE-TEST-001');
    expect(asyncReference).not.toContain('FE-ASYNC-001');

    expect(filterRules(indexDoc.rules, '不存在的关键字XYZ', 'ALL')).toEqual([]);
  });

  it('filters by chapter and applies AND semantics across chapter, level, and query', () => {
    expect(filterRules(indexDoc.rules, '', 'ALL', 'ALL')).toEqual(
      filterRules(indexDoc.rules, '', 'ALL')
    );

    for (const chapterCode of ['01', '07', '11', '13', '20']) {
      const expectedInChapter = expectedRules
        .filter((r: { chapter: string }) => r.chapter === chapterCode)
        .map((r: { id: string }) => r.id);
      const actualInChapter = filterRules(indexDoc.rules, '', 'ALL', chapterCode).map((r) => r.id);
      expect(actualInChapter).toEqual(expectedInChapter);
    }

    expect(filterRules(indexDoc.rules, '', 'ALL', '99')).toEqual([]);

    const reactMandatory = filterRules(indexDoc.rules, '', '强制', '07').map((r) => r.id);
    expect(reactMandatory).toContain('FE-REACT-001');
    expect(reactMandatory).toContain('FE-REACT-002');
    expect(reactMandatory).not.toContain('FE-REACT-003');

    const reactRecommended = filterRules(indexDoc.rules, '', '推荐', '07').map((r) => r.id);
    expect(reactRecommended).toEqual(['FE-REACT-003']);

    const a11yCombined = filterRules(indexDoc.rules, '辅助技术', '强制', '13').map((r) => r.id);
    expect(a11yCombined).toContain('FE-A11Y-002');
    expect(filterRules(indexDoc.rules, '辅助技术', '强制', '07')).toEqual([]);

    // 精确编号命中仍须遵守章节筛选的 AND 语义
    expect(filterRules(indexDoc.rules, 'fehtml001', 'ALL', '02').map((r) => r.id)).toEqual([
      'FE-HTML-001'
    ]);
    expect(filterRules(indexDoc.rules, 'fehtml001', 'ALL', '07')).toEqual([]);
  });
});
