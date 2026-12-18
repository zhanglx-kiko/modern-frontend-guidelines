import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  filterSvelteRules,
  parseSvelteValidationActionData,
  resolveSvelteViewer,
  sameSortedRuleIds,
  sanitizeStoredRuleIds,
  sanitizeSvelteViewer,
  type SvelteRuleItem
} from '../src/lib/filter.ts';

const SAMPLE: readonly SvelteRuleItem[] = [
  {
    id: 'FE-SVELTE-001',
    titleZh: 'Svelte 5 优先采用 $state 与纯 $derived，禁止用 $effect 镜像派生状态',
    titleEn: 'Use Svelte 5 $state and pure $derived instead of $effect mirroring',
    level: '强制',
    chapter: '10',
    domain: 'SVELTE'
  },
  {
    id: 'FE-SSR-004',
    titleZh: 'SvelteKit 服务端 load 严禁跨请求共享模块级状态并隔离服务端机密',
    titleEn: 'Keep SvelteKit server load state per-request and isolated from secrets',
    level: '强制',
    chapter: '11',
    domain: 'SSR'
  }
];

describe('svelte-kit pure filter, viewer resolution, and validation receipt parser', () => {
  it('matches compact rule ID and sanitizes viewer identity', () => {
    const res = filterSvelteRules(SAMPLE, 'fesvelte001', 'ALL');
    assert.equal(res.length, 1);
    assert.equal(res[0]?.id, 'FE-SVELTE-001');

    assert.equal(sanitizeSvelteViewer('bob-dev'), 'bob-dev');
    assert.equal(sanitizeSvelteViewer('../etc/passwd'), 'guest');
  });

  it('prioritizes query over x-demo-viewer header consistently', () => {
    assert.equal(resolveSvelteViewer(new URLSearchParams(), new Headers()), 'guest');
    assert.equal(
      resolveSvelteViewer(new URLSearchParams(), new Headers({ 'x-demo-viewer': 'hdr_user' })),
      'hdr_user'
    );
    assert.equal(
      resolveSvelteViewer(
        new URLSearchParams('viewer=query_wins'),
        new Headers({ 'x-demo-viewer': 'hdr_loses' })
      ),
      'query_wins'
    );
    assert.equal(
      resolveSvelteViewer(
        new URLSearchParams('viewer='),
        new Headers({ 'x-demo-viewer': 'hdr_user' })
      ),
      'guest'
    );
    assert.equal(
      resolveSvelteViewer(new URLSearchParams('viewer=first_u&viewer=second_u'), new Headers()),
      'first_u'
    );
  });

  it('validates stored IDs and server validation receipts strictly', () => {
    const allowed = new Set(['FE-SVELTE-001', 'FE-SSR-004']);
    assert.deepEqual(
      sanitizeStoredRuleIds(['FE-SVELTE-001', 'FE-UNKNOWN-999', 'FE-SVELTE-001'], allowed),
      ['FE-SVELTE-001']
    );
    assert.equal(
      sameSortedRuleIds(['FE-SSR-004', 'FE-SVELTE-001'], ['FE-SVELTE-001', 'FE-SSR-004']),
      true
    );

    const receipt = parseSvelteValidationActionData(
      {
        ok: true,
        validated: true,
        persistedOnServer: false,
        viewer: 'bob-dev',
        validatedCount: 1,
        validatedRuleIds: ['FE-SVELTE-001'],
        levelCounts: { 强制: 1, 推荐: 0, 参考: 0 }
      },
      'bob-dev',
      ['FE-SVELTE-001'],
      SAMPLE
    );
    assert.ok(receipt);
    for (const change of [
      { viewer: 'someone-else' },
      { error: 'conflict' },
      { validatedCount: 2 },
      { levelCounts: { 强制: 0, 推荐: 1, 参考: 0 } },
      { persistedOnServer: true }
    ]) {
      assert.equal(
        parseSvelteValidationActionData(
          { ...receipt, ok: true, ...change },
          'bob-dev',
          ['FE-SVELTE-001'],
          SAMPLE
        ),
        null
      );
    }
    assert.equal(receipt.validatedCount, 1);

    assert.equal(
      parseSvelteValidationActionData(
        {
          ok: true,
          validated: true,
          persistedOnServer: false,
          viewer: 'bob-dev',
          validatedCount: 1,
          validatedRuleIds: ['FE-SSR-004'],
          levelCounts: { 强制: 1, 推荐: 0, 参考: 0 }
        },
        'bob-dev',
        ['FE-SVELTE-001'],
        SAMPLE
      ),
      null
    );
  });
});
