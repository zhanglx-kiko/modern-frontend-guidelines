import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  filterAngularRules,
  parseAngularRulesPayload,
  type AngularRuleItem
} from '../src/app/rule-filter.ts';

const SAMPLE: readonly AngularRuleItem[] = [
  {
    id: 'FE-ANG-001',
    titleZh: 'Angular 优先采用 Signals 与纯 computed，禁止在派生中触发副作用',
    titleEn: 'Use Angular Signals and pure computed derivations without side effects',
    level: '强制',
    chapter: '09',
    domain: 'ANG'
  },
  {
    id: 'FE-ANG-002',
    titleZh: 'Angular 异步订阅与资源必须绑定 DestroyRef 或 takeUntilDestroyed 释放',
    titleEn: 'Tie Angular subscriptions and resources to DestroyRef or takeUntilDestroyed',
    level: '强制',
    chapter: '09',
    domain: 'ANG'
  }
];

describe('angular pure filter and runtime contract parser', () => {
  it('filters by compact rule ID and rejects malformed index payloads', () => {
    const hits = filterAngularRules(SAMPLE, 'feang002', 'ALL');
    assert.equal(hits.length, 1);
    assert.equal(hits[0]?.id, 'FE-ANG-002');

    const parsed = parseAngularRulesPayload({ rules: SAMPLE });
    assert.equal(parsed.length, 2);

    assert.throws(() => parseAngularRulesPayload({ rules: [{ id: 123 }] }));
  });
});
