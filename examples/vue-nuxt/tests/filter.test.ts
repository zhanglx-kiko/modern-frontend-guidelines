import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  filterNuxtRules,
  resolveNuxtViewer,
  sanitizeNuxtViewer,
  type NuxtRuleItem
} from '../app/utils/filter.ts';

const SAMPLE: readonly NuxtRuleItem[] = [
  {
    id: 'FE-VUE-001',
    titleZh: '保持 computed 纯净且禁止子组件直接修改 props',
    titleEn: 'Keep Vue computed properties pure and do not mutate props',
    level: '强制',
    chapter: '08',
    domain: 'VUE'
  },
  {
    id: 'FE-SSR-003',
    titleZh: 'Nuxt SSR 数据获取复用 payload 防客户端水合后重复请求',
    titleEn: 'Reuse Nuxt SSR payload to prevent duplicate client fetches',
    level: '强制',
    chapter: '11',
    domain: 'SSR'
  }
];

describe('vue-nuxt pure filter and viewer resolution', () => {
  it('filters by compact rule ID, keyword, and level cleanly', () => {
    const res = filterNuxtRules(SAMPLE, 'fevue001', 'ALL');
    assert.equal(res.length, 1);
    assert.equal(res[0]?.id, 'FE-VUE-001');
    assert.equal(filterNuxtRules(SAMPLE, 'fevue001', '参考').length, 0);
  });

  it('sanitizes untrusted viewer values safely', () => {
    assert.equal(sanitizeNuxtViewer('alice_01'), 'alice_01');
    assert.equal(sanitizeNuxtViewer('<script>alert(1)</script>'), 'guest');
    assert.equal(sanitizeNuxtViewer('   '), 'guest');
    assert.equal(sanitizeNuxtViewer(undefined), 'guest');
  });

  it('resolves query vs x-demo-viewer header consistently for SSR and hydration', () => {
    assert.equal(resolveNuxtViewer(undefined, undefined), 'guest');
    assert.equal(resolveNuxtViewer('query_reader', undefined), 'query_reader');
    assert.equal(resolveNuxtViewer(undefined, 'header_reader'), 'header_reader');
    assert.equal(resolveNuxtViewer('same_reader', 'same_reader'), 'same_reader');
    assert.equal(resolveNuxtViewer('query_wins', 'header_loses'), 'query_wins');
    assert.equal(resolveNuxtViewer('', 'header_reader'), 'guest');
    assert.equal(resolveNuxtViewer('<bad>', 'header_reader'), 'guest');
    assert.equal(resolveNuxtViewer(['first_dup', 'second_dup'], 'header_reader'), 'first_dup');
    assert.equal(resolveNuxtViewer(undefined, '   '), 'guest');
    assert.equal(resolveNuxtViewer(undefined, 'bad<header>'), 'guest');
  });
});
