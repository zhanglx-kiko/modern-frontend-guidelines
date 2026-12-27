---
id: FE-JS-004
titleZh: 按任务边界控制并发，别用微任务等待画面刷新
titleEn: Bound concurrency and plan when to yield
summaryEn: Start work in bounded groups. Awaiting an already fulfilled promise resumes in a microtask and does not guarantee a paint or an opportunity for input.
level: 推荐
chapter: '04'
domain: JS
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 浏览器批量加载预览、生成本地摘要和可取消计算
sources:
  - key: whatwg-event-loop
    basis: 微任务检查点处理队列直到清空，渲染另有调度条件。
    boundary: 不能由一次 await 推断页面已绘制。MessageChannel/setTimeout/rAF 之间的选择口径为本条 LX 约定。
  - key: mdn-scheduler-yield
    basis: scheduler.yield() 把续跑排到后续任务，默认 user-visible 并进入优先队列，仅在 scheduler.postTask() 任务内才继承其优先级与中止信号；须先探测 globalThis.scheduler?.yield 再回退，Safari 尚未实现。
    boundary: 该 API 为 Limited availability、非 Baseline，不能假定可用；让出只给浏览器处理输入与绘制的机会，不保证某次绘制一定发生。
  - key: ecma-promise-combinators
    basis: Promise.allSettled 汇集各项状态。
    boundary: 并发上限取决于任务何时启动。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未自动采集业务峰值和帧时间，需分别用可控任务与浏览器性能记录验证。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。另用大量同步命中测量输入延迟。
exceptions:
  allowed: true
  summary: 少量独立请求可直接并发。
  conditions:
    - 分组中若存在慢任务，可用固定数量的消费者按完成顺序领取下一项。
  approvalAndVerification: 结合接口容量、耗时分布和用户可中断要求选取策略。
relatedRules:
  - FE-JS-002
  - FE-PERF-002
  - FE-ASYNC-001
keywords:
  zh:
    - 微任务
    - 事件循环
    - 并发上限
    - 批量加载
    - 卡顿
  en:
    - event loop
    - microtask
    - bounded concurrency
    - yielding
---

## 正文规定

对大批量任务，根据服务容量和实测资源开销限制同时启动数。保存待执行函数或输入，轮到时再调用。已启动全部请求后再分组等待，无法降低启动峰值。

需要响应输入时，将重计算移到合适的 Worker，或按时间预算分成多个任务并在片间真正让出主线程。`await Promise.resolve()` 不是让出：微任务检查点会持续清空队列，连续微任务可推迟渲染与输入处理。合规让出手段按语义选择并先做可用性探测：`scheduler.yield()`（可用时优先，续跑保持任务优先级语义；Safari 尚未实现，靠探测退回）；`setTimeout(0)` 让出到宏任务（有嵌套钳制延迟）；`MessageChannel` 让出到宏任务且无钳制，但需管理端口生命周期；`requestAnimationFrame` 只保证在下一次绘制前回调，回调内同步重活仍会推迟该帧绘制，不能当作让出。分批请求（并发上限）与让出主线程（单任务切片）解决不同问题，不能根据其中一个推断另一个已解决。

## 原因与典型错误后果

每项都在 `map` 中发起下载，传给 `allSettled` 前已经同时占用资源。若改为连续微任务处理大量缓存命中，取消按钮可能等到全部完成才能响应。

## 正例

```js
// 简单分组。调用方按 id 呈现成功项和错误，慢项会拖住同组。
export async function previews(ids, limit, load) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('limit');
  const queue = [...ids];
  const results = [];
  for (let i = 0; i < queue.length; i += limit) {
    const batch = queue.slice(i, i + limit);
    const outcomes = await Promise.allSettled(batch.map(async (id) => load(id)));
    outcomes.forEach((outcome, j) => results.push({ id: batch[j], outcome }));
  }
  return results;
}

// 让出主线程：探测 scheduler.yield，不可用时退到 MessageChannel 宏任务
export function yieldToHost() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close(); // 端口用完就关，别靠 GC，Node 里不关会挂住进程
      channel.port2.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });
}

// 按时间预算切片处理同步重活，片间让出，输入与绘制得以插队。
// 单项本身就超预算时切片也救不了，先把单项拆小或移到 Worker。
export async function processInSlices(items, processOne, budgetMs = 8) {
  if (!Number.isFinite(budgetMs) || budgetMs < 0) throw new RangeError('budgetMs');
  let sliceStart = performance.now();
  for (const item of items) {
    processOne(item);
    if (performance.now() - sliceStart >= budgetMs) {
      await yieldToHost();
      sliceStart = performance.now();
    }
  }
}
```

## 反例

```js
export async function previews(ids, load) {
  const pending = ids.map((id) => load(id)); // 已全部启动
  for (const task of pending) {
    await task; // 前项失败后其他拒绝还可能无人处理
    await Promise.resolve(); // 未保证绘制
  }
}
```

## 例外与不适用条件

少量独立请求可直接并发。分组中若存在慢任务，可用固定数量的消费者按完成顺序领取下一项。

## 检查方式与覆盖边界

给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。另用大量同步命中测量输入延迟。

本仓未自动采集业务峰值和帧时间，需分别用可控任务与浏览器性能记录验证。
