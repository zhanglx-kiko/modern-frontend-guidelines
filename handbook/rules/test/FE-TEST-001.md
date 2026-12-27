---
id: FE-TEST-001
titleZh: 使用可控 Promise 构造稳定的异步时序测试
titleEn: Use controllable Promises to construct deterministic asynchronous ordering tests
summaryEn: Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception.
level: 参考
chapter: '18'
domain: TEST
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - node
    - browser
    - universal
  phases:
    - test
  languages:
    - typescript
    - javascript
  languageVersion: ES2022+ / TypeScript 6.0 (strict)
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 并发请求乱序、过期失败、加载态保护与 A-B-A 切换的单元测试
    - 消除依赖固定 sleep 等待的脆弱异步测试
sources:
  - key: vitest-testing-async
    basis: 'Vitest 异步测试指南（Testing Asynchronous Code）只支撑直接 await Promise 并断言异步结果这一基础做法；可控 Promise（Deferred）编排顺序是凌霄版工程实践，不由该指南背书。'
    boundary: 'Vitest 不强制单一异步控制手法；本条提供的 createDeferred 辅助函数是具体可选实现参考，并非唯一正确方式。'
  - key: playwright-network
    basis: 'Playwright Network 文档支持通过 page.route() 拦截并手动控制真实浏览器网络响应放行时机，并配合 requestfailed 与 waitForResponse 观察客户端真实请求结果。'
    boundary: '网络拦截适合真实浏览器端到端链路，而在纯逻辑/状态层验证无法取消或取消过晚的迟到响应时，可控数据加载器更直接且无抖动。'
  - key: playwright-assertions
    basis: 'Playwright Assertions 文档倡导基于用户可见状态、角色与焦点的 web-first 自动重试断言，替代固定时间等待。'
    boundary: '自动重试断言可降低 UI 渲染抖动，但仍须在控制层先证明预期的请求与响应先后顺序真实发生。'
  - key: lx-engineering-policy
    basis: '本条定级为【参考】，是想给出一套可复用的确定性时序测试写法，支撑 FE-ASYNC-001 的严格验收，而不强迫所有业务项目只采用这一种测试工具。'
    boundary: '允许项目根据测试层级选择可控 Promise、假时钟或 Playwright 路由拦截，但禁止仅靠不可控的固定 setTimeout 猜测竞态顺序。'
verification:
  methods:
    - unit
    - manual
  coverage: partial
  coverageSummary: 'tests/unit/deferred.ts 与 tests/unit/async-controller.test.ts 实际运行并验证全部 7 项确定性乱序与恢复场景；团队在具体测试中选用何种异步控制机制属于评审权衡项。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/deferred.ts
    - tests/unit/async-controller.test.ts
  manualReviewPoints:
    - 确认异步竞态测试将可控 Promise 真正接入了数据加载器并驱动生产控制器，而非声明未连接的孤立变量
    - 确认测试记录并断言了真实的请求发出顺序与响应完成顺序，并在旧请求完全结算后再断言最终状态
    - 确认在浏览器层通过 Playwright 路由拦截验证时，不把测试代码自身异常吞掉伪装为客户端取消
exceptions:
  allowed: true
  summary: '本条本身属于【参考】级可选方案；团队可按测试层级选用假时钟、网络路由拦截或真实后端可控闸门，只要能确定性证明目标时序确实发生。'
  conditions:
    - '涉及节流、防抖或轮询间隔的测试，优先使用测试框架的假时钟（如 vi.useFakeTimers）而非手工 Deferred'
    - '需要验证真实浏览器 Fetch、AbortController 与 DOM 渲染联动的场景，结合 Playwright page.route() 拦截器控制响应放行'
  approvalAndVerification: '【参考】条款不设阻断审批；用于验证 FE-ASYNC-001 时，须在测试代码与交付说明中证明所选方法能够稳定复现目标时序。'
relatedRules:
  - FE-ASYNC-001
  - FE-API-001
  - FE-AGT-001
keywords:
  zh:
    - 可控Promise
    - 异步时序测试
    - Deferred
    - 确定性测试
    - 乱序验证
    - Vitest
  en:
    - controllable promise
    - deferred promise
    - deterministic async test
    - race condition testing
    - vitest
    - playwright route
---

## 正文规定

1. 验证异步竞态、过期结果保护、加载态交错与错误重试等对完成顺序敏感的行为时，推荐采用**可控 Promise（Deferred）**等确定性同步手段，显式编排每个请求的发出、挂起、完成或失败顺序，**避免使用不稳定的固定 `setTimeout` 猜测执行顺序**。
2. 构造可控异步测试时应遵循三项基本做法：
   - **真正连通可控加载器与生产控制器**：将每次调用创建的 `deferred.promise` 作为加载器返回值注入真实的生产状态控制器（如 `RuleExplorerController`），调用真实生产方法（如 `controller.selectRule(...)`），不得在测试中重写一份演示版控制器；
   - **显式观察顺序与中间态**：断言 A、B 的请求发出顺序；释放 B 并等待 B 结算后断言中间态；再释放迟到的 A 并等待 A 完全结算后，断言完成顺序与最终状态仍归属 B；
   - **按层级权衡实现方式**：纯状态/数据层优先用可控 Promise 验证无法取消或取消过晚的迟到响应；定时器/防抖逻辑优先用假时钟；真实浏览器交互与真实 HTTP 链路结合 Playwright `page.route()` 与 `waitForResponse` / `requestfailed` 验证。
3. 本条为**【参考】**级实践指南：可控 Promise 是一种经本仓验证清晰、零抖动的具体实现，**不得将其强制规定为所有项目的唯一异步测试手段**；确定性时序证明的强制力来自 `FE-ASYNC-001` 的验收要求，本条只提供实现方法，不单独施加强制。

## 原因与典型错误后果

如果竞态测试依赖“让请求 A `setTimeout(100)`、请求 B `setTimeout(20)`，然后测试里 `sleep(200)`”，在 CI 高负载、冷启动或不同操作系统调度下极易发生：

- 偶发时序反转导致测试无故闪烁（flaky）；
- 实际测试里 A 在 B 发出前就已经返回，根本没有构造出乱序场景，测试却“绿灯通过”制造虚假安全感；
- 测试只断言“旧请求被调用了 `abort()`”就提前结束，没有验证取消过晚或底层不可取消时迟到数据是否真的被状态层拦住。

## 正例

以下节选自本仓实际运行通过的 `tests/unit/deferred.ts` 与 `tests/unit/async-controller.test.ts`（调用生产控制器 `examples/rule-explorer/src/controller.ts` 的 `selectRule` 方法）：7 项时序验证中此处只展示乱序 1 项，其余见仓内测试文件；夹具由 `loadRealIndex` / `loadRealDetail` 从 `generated/explorer/` 读取真实 JSON，此处以调用形式标明来源，片段不可脱离仓内夹具独立运行。

```ts
import { RuleExplorerController } from '../../examples/rule-explorer/src/controller.js';
import type {
  RuleDataLoader,
  RuleDetailDocument,
  RuleIndexDocument
} from '../../examples/rule-explorer/src/types.js';
import { createDeferred, type Deferred } from './deferred.js';

interface RecordedRequest {
  readonly ruleId: string;
  readonly deferred: Deferred<RuleDetailDocument>;
  readonly signal?: AbortSignal;
}

// 1. 构造可控加载器：每次 loadRuleDetail 返回对应 deferred.promise（故意不因 abort 立即拒绝，模拟取消过晚）
function createControllableLoader(indexDoc: RuleIndexDocument) {
  const requests: RecordedRequest[] = [];
  const loader: RuleDataLoader = {
    async loadIndex(): Promise<RuleIndexDocument> {
      return indexDoc;
    },
    loadRuleDetail(ruleId: string, signal?: AbortSignal): Promise<RuleDetailDocument> {
      const deferred = createDeferred<RuleDetailDocument>();
      requests.push({ ruleId, deferred, signal });
      return deferred.promise;
    }
  };
  return { loader, requests };
}

// 2. 在测试中确定性编排：A 先发 -> B 后发 -> B 先成功 -> A 迟到成功 -> 断言发出顺序、完成顺序与最终状态
const indexDoc = loadRealIndex();
const detailA = loadRealDetail('FE-HTML-001');
const detailB = loadRealDetail('FE-CSS-001');
const { loader, requests } = createControllableLoader(indexDoc);
const controller = new RuleExplorerController(loader);
await controller.initialize();

const events: string[] = [];
const runA = controller.selectRule('FE-HTML-001').finally(() => events.push('A-settled'));
const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-settled'));

// 确认发出顺序及 AbortController 优化已触发
expect(requests.map((r) => r.ruleId)).toEqual(['FE-HTML-001', 'FE-CSS-001']);
expect(requests[0]?.signal?.aborted).toBe(true);

// 先放行 B 并等待 B 结算
requests[1]?.deferred.resolve(detailB);
await runB;
expect(controller.getState().detail?.id).toBe('FE-CSS-001');

// 再放行迟到的 A 并等待 A 完全结算，断言 B 不被覆盖
requests[0]?.deferred.resolve(detailA);
await runA;
expect(events).toEqual(['B-settled', 'A-settled']);
expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
expect(controller.getState().detail?.id).toBe('FE-CSS-001');
expect(controller.getState().detailError).toBeNull();
expect(controller.getState().detailLoading).toBe(false);
```

## 反例

```ts
// 反例：仅依赖固定时间等待猜测乱序，且未证明 A 晚于 B 结算，更未等待 A 真正完成
test('fragile race test', async () => {
  void controller.selectRule('FE-HTML-001'); // 内部假设 80ms 返回
  void controller.selectRule('FE-CSS-001'); // 内部假设 20ms 返回
  await new Promise((r) => setTimeout(r, 50)); // 此时 A 可能还没返回！
  expect(controller.getState().detail?.id).toBe('FE-CSS-001');
});
```

## 例外与不适用条件

- 涉及计时器、轮询、指数退避或防抖（debounce/throttle）逻辑时，假时钟比手工 Deferred 更贴合待测行为。
- 涉及真实浏览器渲染、真实 Fetch 管线、HTTP 状态码与 `AbortController` 协作时，应配合 Playwright `page.route()` 拦截器在真实浏览器中完成端到端验证。
- 若团队已有基于消息屏障、可控队列或 MSW 的确定性时序方案且能同样证明事件顺序与最终状态，无需强行替换为 `createDeferred`。

## 检查方式与覆盖边界

- **单元测试（`unit`）**：`tests/unit/deferred.ts` 提供零依赖 TypeScript 严格实现，`tests/unit/async-controller.test.ts` 使用该辅助函数对生产 `RuleExplorerController` 完成全部 7 项确定性时序验证。
- **人工评审边界（`manual`）**：评审者需核对测试是否真正等待旧请求完全结算、是否直接驱动生产实现，以及是否如实区分单元测试数据层证明与浏览器端到端证明。
