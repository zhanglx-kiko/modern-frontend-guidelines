---
id: FE-JS-004
titleZh: 限制同时启动的任务数，别先全部启动再分组等待
titleEn: Bound how many tasks start at once; do not start everything then group the waiting
summaryEn: Start work in bounded groups, storing functions or inputs until their turn. Grouping already-started tasks does not lower the starting peak. Yielding the main thread is covered by FE-PERF-006.
level: 推荐
chapter: '04'
domain: JS
status: active
introducedIn: '1.0.0'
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
    - 浏览器批量加载预览、批量请求与可取消计算的并发上限
sources:
  - key: ecma-promise-combinators
    basis: Promise.allSettled 汇集各项状态。
    boundary: 并发上限取决于任务何时启动。
  - key: lx-engineering-policy
    basis: 按服务容量与实测资源开销限制同时启动数、保存待执行函数或输入轮到再调用，为凌霄版工程约定；让出主线程见 FE-PERF-006。
    boundary: 并发上限的具体数值取决于服务容量与任务开销，须实测选取。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未自动采集业务峰值，需用可控任务验证启动数。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。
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
  - FE-PERF-006
  - FE-JS-009
keywords:
  zh:
    - 并发上限
    - 批量加载
    - 启动峰值
  en:
    - bounded concurrency
    - concurrency limit
---

## 正文规定

对大批量任务，根据服务容量和实测资源开销限制同时启动数。保存待执行函数或输入，轮到时再调用。已启动全部请求后再分组等待，无法降低启动峰值。

单任务太长、需要让出主线程是另一回事，见 `FE-PERF-006`；分批请求（并发上限）与让出主线程（单任务切片）解决不同问题，不能根据其中一个推断另一个已解决。

## 原因与典型错误后果

每项都在 `map` 中发起下载，传给 `allSettled` 前已经同时占用资源，连接、内存与服务端配额的峰值在启动瞬间就已形成，后续分组等待降不下来。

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
```

## 反例

```js
export async function previews(ids, load) {
  const pending = ids.map((id) => load(id)); // 已全部启动
  for (const task of pending) {
    await task; // 前项失败后其他拒绝还可能无人处理
  }
}
```

## 例外与不适用条件

少量独立请求可直接并发。分组中若存在慢任务，可用固定数量的消费者按完成顺序领取下一项。

## 检查方式与覆盖边界

给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。

本仓未自动采集业务峰值，需用可控任务验证。
