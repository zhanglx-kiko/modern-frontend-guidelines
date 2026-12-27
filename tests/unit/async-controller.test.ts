import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  parseRuleDetailDocument,
  parseRuleIndexDocument
} from '../../examples/rule-explorer/src/contracts.js';
import { RuleExplorerController } from '../../examples/rule-explorer/src/controller.js';
import {
  RuleDataError,
  type RuleDataLoader,
  type RuleDetailDocument,
  type RuleIndexDocument
} from '../../examples/rule-explorer/src/types.js';
import { createDeferred, type Deferred } from './deferred.js';

const repoRoot = path.resolve(import.meta.dirname, '../..');

function loadRealIndex(): RuleIndexDocument {
  return parseRuleIndexDocument(
    JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'generated/explorer/index.json'), 'utf8')
    ) as unknown
  );
}

function loadRealDetail(ruleId: string): RuleDetailDocument {
  return parseRuleDetailDocument(
    JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'generated/explorer/rules', `${ruleId}.json`), 'utf8')
    ) as unknown,
    ruleId
  );
}

interface RecordedRequest {
  readonly callIndex: number;
  readonly ruleId: string;
  readonly deferred: Deferred<RuleDetailDocument>;
  readonly signal?: AbortSignal | undefined;
}

/**
 * 可控数据加载器：故意不因 AbortSignal 立即拒绝，模拟取消过晚或底层请求不可取消时的迟到响应，
 * 用于在生产 RuleExplorerController 上严格验证 FE-ASYNC-001 的代次保护。
 */
function createControllableLoader(indexDoc: RuleIndexDocument) {
  const requests: RecordedRequest[] = [];
  const loader: RuleDataLoader = {
    async loadIndex(): Promise<RuleIndexDocument> {
      return indexDoc;
    },
    loadRuleDetail(ruleId: string, signal?: AbortSignal): Promise<RuleDetailDocument> {
      const deferred = createDeferred<RuleDetailDocument>();
      requests.push({
        callIndex: requests.length + 1,
        ruleId,
        deferred,
        signal
      });
      return deferred.promise;
    }
  };
  return { loader, requests };
}

describe('FE-ASYNC-001 & FE-UX-001 deterministic async controller verification', () => {
  const indexDoc = loadRealIndex();
  const detailA = loadRealDetail('FE-HTML-001');
  const detailB = loadRealDetail('FE-CSS-001');

  it('Scenario 1: stale success from A resolving after B succeeds must not overwrite B', async () => {
    const { loader, requests } = createControllableLoader(indexDoc);
    const controller = new RuleExplorerController(loader);
    await controller.initialize();

    const events: string[] = [];
    const runA = controller.selectRule('FE-HTML-001').finally(() => events.push('A-settled'));
    const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-settled'));

    expect(requests).toHaveLength(2);
    expect(requests[0]?.ruleId).toBe('FE-HTML-001');
    expect(requests[1]?.ruleId).toBe('FE-CSS-001');
    // 确认 AbortController 也被触发（资源优化），但我们的可控加载器仍让 A 迟到返回
    expect(requests[0]?.signal?.aborted).toBe(true);

    requests[1]?.deferred.resolve(detailB);
    await runB;

    expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
    expect(controller.getState().detail?.id).toBe('FE-CSS-001');
    expect(controller.getState().detailLoading).toBe(false);
    expect(controller.getState().detailError).toBeNull();

    // 迟到的 A 随后成功返回，等待 A 完全结算
    requests[0]?.deferred.resolve(detailA);
    await runA;

    expect(events).toEqual(['B-settled', 'A-settled']);
    expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
    expect(controller.getState().detail?.id).toBe('FE-CSS-001');
    expect(controller.getState().detailError).toBeNull();
    expect(controller.getState().detailLoading).toBe(false);
  });

  it('Scenario 2: stale failure from A after B succeeds must not overwrite B or show an error', async () => {
    const { loader, requests } = createControllableLoader(indexDoc);
    const controller = new RuleExplorerController(loader);
    await controller.initialize();

    const events: string[] = [];
    const runA = controller.selectRule('FE-HTML-001').finally(() => events.push('A-failed'));
    const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-succeeded'));

    requests[1]?.deferred.resolve(detailB);
    await runB;
    expect(controller.getState().detail?.id).toBe('FE-CSS-001');

    requests[0]?.deferred.reject(new RuleDataError('http', 'HTTP 500', { httpStatus: 500 }));
    await runA;

    expect(events).toEqual(['B-succeeded', 'A-failed']);
    expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
    expect(controller.getState().detail?.id).toBe('FE-CSS-001');
    expect(controller.getState().detailError).toBeNull();
    expect(controller.getState().detailLoading).toBe(false);
  });

  it('Scenario 3: early completion of stale request A must not prematurely turn off B loading state', async () => {
    const { loader, requests } = createControllableLoader(indexDoc);
    const controller = new RuleExplorerController(loader);
    await controller.initialize();

    const events: string[] = [];
    const runA = controller.selectRule('FE-HTML-001').finally(() => events.push('A-settled-first'));
    const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-settled-second'));

    // A 在 B 仍在等待时先结束
    requests[0]?.deferred.resolve(detailA);
    await runA;

    expect(events).toEqual(['A-settled-first']);
    expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
    expect(controller.getState().detailLoading).toBe(true);
    expect(controller.getState().detail).toBeNull();

    // B 最终完成
    requests[1]?.deferred.resolve(detailB);
    await runB;

    expect(events).toEqual(['A-settled-first', 'B-settled-second']);
    expect(controller.getState().detailLoading).toBe(false);
    expect(controller.getState().detail?.id).toBe('FE-CSS-001');
  });

  it('Scenario 4: clearing selection or filters prevents late response A from repopulating detail', async () => {
    const { loader, requests } = createControllableLoader(indexDoc);
    const controller = new RuleExplorerController(loader);
    await controller.initialize();

    controller.setQuery('按钮');
    const runA = controller.selectRule('FE-HTML-001');
    expect(controller.getState().detailLoading).toBe(true);

    controller.clearSelection();
    expect(controller.getState().selectedRuleId).toBeNull();
    expect(controller.getState().detailLoading).toBe(false);
    expect(controller.getState().query).toBe('按钮');

    requests[0]?.deferred.resolve(detailA);
    await runA;

    expect(controller.getState().selectedRuleId).toBeNull();
    expect(controller.getState().detail).toBeNull();
    expect(controller.getState().detailLoading).toBe(false);

    // 同样验证 clearFilters 后的迟到回填保护
    const runSecond = controller.selectRule('FE-CSS-001');
    controller.clearFilters();
    requests[1]?.deferred.resolve(detailB);
    await runSecond;

    expect(controller.getState().query).toBe('');
    expect(controller.getState().levelFilter).toBe('ALL');
    expect(controller.getState().selectedRuleId).toBeNull();
    expect(controller.getState().detail).toBeNull();
  });

  it('Scenario 5: recoverable failure preserves search/filter/selection context and clears error after retry', async () => {
    const { loader, requests } = createControllableLoader(indexDoc);
    const controller = new RuleExplorerController(loader);
    await controller.initialize();

    controller.setQuery('HTML');
    controller.setLevelFilter('强制');

    const firstAttempt = controller.selectRule('FE-HTML-001');
    requests[0]?.deferred.reject(new RuleDataError('http', 'HTTP 503', { httpStatus: 503 }));
    await firstAttempt;

    const failedState = controller.getState();
    expect(failedState.query).toBe('HTML');
    expect(failedState.levelFilter).toBe('强制');
    expect(failedState.selectedRuleId).toBe('FE-HTML-001');
    expect(failedState.detail).toBeNull();
    expect(failedState.detailError?.kind).toBe('http');
    expect(failedState.detailError?.httpStatus).toBe(503);

    const retryAttempt = controller.retrySelectedRule();
    expect(requests).toHaveLength(2);
    expect(requests[1]?.ruleId).toBe('FE-HTML-001');
    expect(controller.getState().detailLoading).toBe(true);
    expect(controller.getState().detailError).toBeNull();

    requests[1]?.deferred.resolve(detailA);
    await retryAttempt;

    const recovered = controller.getState();
    expect(recovered.query).toBe('HTML');
    expect(recovered.levelFilter).toBe('强制');
    expect(recovered.selectedRuleId).toBe('FE-HTML-001');
    expect(recovered.detail?.id).toBe('FE-HTML-001');
    expect(recovered.detailError).toBeNull();
    expect(recovered.detailLoading).toBe(false);
  });

  it('Scenario 6: rapid A -> B -> A switching rejects early A payload masquerading as newer A', async () => {
    const { loader, requests } = createControllableLoader(indexDoc);
    const controller = new RuleExplorerController(loader);
    await controller.initialize();

    const staleDetailA: RuleDetailDocument = {
      ...detailA,
      titleZh: '【早期 A 迟到快照】不应覆盖最新 A'
    };
    const freshDetailA: RuleDetailDocument = {
      ...detailA,
      titleZh: '【最新 A 有效快照】'
    };

    const events: string[] = [];
    const runFirstA = controller.selectRule('FE-HTML-001').finally(() => events.push('A1-settled'));
    const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-settled'));
    const runSecondA = controller
      .selectRule('FE-HTML-001')
      .finally(() => events.push('A2-settled'));

    expect(requests.map((r) => r.ruleId)).toEqual(['FE-HTML-001', 'FE-CSS-001', 'FE-HTML-001']);

    // 先让早期 A 返回：虽然当前 selectedRuleId 也是 FE-HTML-001，但代次已过期，绝不能被采纳！
    requests[0]?.deferred.resolve(staleDetailA);
    await runFirstA;
    expect(controller.getState().detail).toBeNull();
    expect(controller.getState().detailLoading).toBe(true);

    // 再让 B 返回：同样过期
    requests[1]?.deferred.resolve(detailB);
    await runB;
    expect(controller.getState().detail).toBeNull();
    expect(controller.getState().detailLoading).toBe(true);

    // 最后让第二次 A 返回：应当成功采纳
    requests[2]?.deferred.resolve(freshDetailA);
    await runSecondA;

    expect(events).toEqual(['A1-settled', 'B-settled', 'A2-settled']);
    expect(controller.getState().selectedRuleId).toBe('FE-HTML-001');
    expect(controller.getState().detail?.titleZh).toBe('【最新 A 有效快照】');
    expect(controller.getState().detailLoading).toBe(false);
  });

  it('Scenario 7 (R5): subscriber/render exception must not be caught and misclassified as a network load error', async () => {
    const { loader, requests } = createControllableLoader(indexDoc);
    const controller = new RuleExplorerController(loader);
    await controller.initialize();

    let throwOnceOnDetailReady = true;
    controller.subscribe((state) => {
      if (throwOnceOnDetailReady && state.detail?.id === 'FE-HTML-001' && !state.detailLoading) {
        throwOnceOnDetailReady = false;
        throw new Error('Injected subscriber render crash');
      }
    });

    const run = controller.selectRule('FE-HTML-001');
    requests[0]?.deferred.resolve(detailA);

    // 视图渲染异常必须传播，不得被 controller 捕获并伪装成 detailError(kind='network')
    await expect(run).rejects.toThrow('Injected subscriber render crash');
    expect(controller.getState().detailError).toBeNull();
    expect(controller.getState().detailLoading).toBe(false);
    expect(controller.getState().detail?.id).toBe('FE-HTML-001');
  });
});
