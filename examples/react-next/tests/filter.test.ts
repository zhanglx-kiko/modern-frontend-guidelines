import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  filterRuleSummaries,
  normalizeLevelFilter,
  parseChecklistValidationResponse,
  resolveDemoViewer,
  sameSortedRuleIds,
  sanitizeStoredRuleIds,
  toggleBookmarkId,
  type RuleSummaryItem
} from '../src/lib/filter.ts';

const SAMPLE_RULES: readonly RuleSummaryItem[] = [
  {
    id: 'FE-REACT-002',
    titleZh: '在顶层无条件调用 Hooks，禁止在分支循环中调用',
    titleEn: 'Call React Hooks unconditionally at the top level',
    level: '强制',
    chapter: '07',
    domain: 'REACT'
  },
  {
    id: 'FE-REACT-003',
    titleZh: '仅在同步外部系统时使用 Effect，声明完整依赖并做好清理',
    titleEn: 'Use Effects only to synchronize with external systems',
    level: '推荐',
    chapter: '07',
    domain: 'REACT'
  },
  {
    id: 'FE-SSR-002',
    titleZh: 'Next.js App Router 默认使用 Server Component 并将客户端边界下沉至叶子节点',
    titleEn: 'Keep Next.js App Router components server-first',
    level: '强制',
    chapter: '11',
    domain: 'SSR'
  }
];

describe('react-next pure filter, viewer resolution, local storage & validation receipt contracts', () => {
  it('filters by compact rule ID, level, and keywords without mutating source array', () => {
    const byCompact = filterRuleSummaries(SAMPLE_RULES, 'fereact002', 'ALL');
    assert.equal(byCompact.length, 1);
    assert.equal(byCompact[0]?.id, 'FE-REACT-002');

    const byLevel = filterRuleSummaries(SAMPLE_RULES, '', '推荐');
    assert.equal(byLevel.length, 1);
    assert.equal(byLevel[0]?.id, 'FE-REACT-003');

    assert.equal(normalizeLevelFilter('INVALID'), 'ALL');
    assert.equal(normalizeLevelFilter('强制'), '强制');
  });

  it('toggles bookmark IDs immutably and compares snapshots order-independently', () => {
    const initial: readonly string[] = ['FE-REACT-002'];
    const added = toggleBookmarkId(initial, 'FE-SSR-002');
    assert.deepEqual(added, ['FE-REACT-002', 'FE-SSR-002']);
    assert.deepEqual(initial, ['FE-REACT-002']);

    assert.equal(sameSortedRuleIds(['FE-SSR-002', 'FE-REACT-002'], added), true);
    assert.equal(sameSortedRuleIds(['FE-REACT-002'], added), false);

    const removed = toggleBookmarkId(added, 'FE-REACT-002');
    assert.deepEqual(removed, ['FE-SSR-002']);
  });

  it('resolves demo viewer priority consistently across query, header, conflicts, duplicates, and invalid inputs', () => {
    assert.equal(resolveDemoViewer(undefined, null), 'guest');
    assert.equal(resolveDemoViewer('alice_q', null), 'alice_q');
    assert.equal(resolveDemoViewer(undefined, 'header_reader'), 'header_reader');
    assert.equal(resolveDemoViewer('same_user', 'same_user'), 'same_user');
    assert.equal(resolveDemoViewer('query_wins', 'header_loses'), 'query_wins');
    assert.equal(resolveDemoViewer('', 'header_ignored_on_empty_query'), 'guest');
    assert.equal(resolveDemoViewer('<script>', 'header_ignored_on_bad_query'), 'guest');
    assert.equal(resolveDemoViewer(['first_v', 'second_v'], 'header_v'), 'first_v');
    assert.equal(resolveDemoViewer(undefined, 'bad!header'), 'guest');
  });

  it('sanitizes stored localStorage IDs and validates server checklist receipt strictly', () => {
    const allowed = new Set(SAMPLE_RULES.map((r) => r.id));
    assert.deepEqual(
      sanitizeStoredRuleIds(['FE-REACT-002', 'FE-UNKNOWN-999', 'FE-REACT-002', 123], allowed),
      ['FE-REACT-002']
    );

    const validReceipt = parseChecklistValidationResponse(
      {
        ok: true,
        validated: true,
        viewer: 'alice',
        validatedCount: 2,
        validatedRuleIds: ['FE-REACT-002', 'FE-SSR-002'],
        levelCounts: { 强制: 2, 推荐: 0, 参考: 0 },
        requestId: 'rn-12345678'
      },
      'alice',
      ['FE-SSR-002', 'FE-REACT-002']
    );
    assert.ok(validReceipt);
    assert.equal(validReceipt.validatedCount, 2);

    // 拒绝不匹配载荷、不匹配 viewer、缺失字段及计数矛盾
    assert.equal(
      parseChecklistValidationResponse({ ok: true, validated: true, validatedCount: 1 }, 'alice', [
        'FE-REACT-002'
      ]),
      null
    );
    assert.equal(
      parseChecklistValidationResponse(
        {
          ok: true,
          validated: true,
          viewer: 'bob',
          validatedCount: 1,
          validatedRuleIds: ['FE-REACT-002'],
          levelCounts: { 强制: 1, 推荐: 0, 参考: 0 },
          requestId: 'rn-12345678'
        },
        'alice',
        ['FE-REACT-002']
      ),
      null
    );
  });
});
