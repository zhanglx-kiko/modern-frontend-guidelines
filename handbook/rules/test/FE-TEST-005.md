---
id: FE-TEST-005
titleZh: 分开控制页面时钟和请求完成顺序
titleEn: Control the clock independently of network completion
summaryEn: Install a page clock before timers are created and drive response order separately from debounce deadlines.
level: 参考
chapter: '18'
domain: TEST
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - node
    - browser
  phases:
    - test
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 搜索防抖、会话倒计时、到期刷新和请求竞态
sources:
  - key: pw-clock
    basis: 页面时钟须在使用受控计时 API 前安装。
    boundary: 它不改变服务器、测试进程和真实网络的时间。
  - key: vitest-testing-async
    basis: 测试要返回或等待异步工作。
    boundary: 运行器无法自动证明目标分支确实触发。
  - key: lx-engineering-policy
    basis: 分别证明触发时间、实际发出与回执归属。
    boundary: 没有计时契约的查询用可控响应和自动重试断言即可。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 此处是测试设计片段，未在仓内接入带防抖契约的业务页面，片段不可直接运行，接入时须补齐时钟安装、探针注入与页面前置状态。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 检查时钟覆盖的宿主、测试隔离及证明确实发生的事件。
exceptions:
  allowed: true
  summary: 没有计时契约的查询用可控响应和自动重试断言即可。
  conditions:
    - 服务器过期判断需独立控制服务时间或使用专用测试数据
  approvalAndVerification: 例外须经评审确认时间契约的替代证明方式，时钟恢复与隔离结果随用例记录留存。
relatedRules:
  - FE-TEST-001
  - FE-ASYNC-001
keywords:
  zh:
    - 防抖
    - 时钟
    - 固定等待
    - 乱序
  en:
    - debounce
    - fake timers
    - clock
    - race condition
---

## 正文规定

与 `FE-TEST-001` 的分工：001 用可控 Promise 编排请求完成顺序，本条用可控时钟验证防抖/截止等时间契约本身。时间本身是需求时，在应用创建计时器前安装可控时钟。注意 `page.clock.install()` 只是接管时钟、时间仍自然流动，并不暂停；要冻结时间须在打开页面后另调 `page.clock.pauseAt(...)`，否则真实耗时会混进防抖窗口，边界断言偶发失败。检查截止前、恰到截止和重新计时。测试框架的轮询断言适合等待可观察结果，不适合证明某个时刻之前从未发生过动作。

要验证乱序，先确认两个请求都已实际发出再释放响应。覆盖取消被忽略的迟到成功与失败。恢复时钟、路由和共享状态，避免影响后续用例。

## 原因与典型错误后果

只填两次然后等待最终结果，可能第一次请求从未发出。这样的测试在删除代次保护后仍能通过。

## 正例

```ts
// 测试设计片段（不可直接运行）：search 为搜索框定位器，sent 为请求层同步调度探针的记录数组，
// 网络回执另行控制。时钟必须在打开页面、应用创建计时器之前安装；
// install 后时间仍自然流动、不暂停，须 goto 后 pauseAt 到固定时刻再 fill，
// 否则 fill 与 runFor 之间的真实耗时会越过 300ms 防抖截止，空集断言偶发失败：
//   await page.clock.install({ time: new Date('2026-12-27T10:00:00+08:00') });
//   await page.goto('/search');
//   await page.clock.pauseAt(new Date('2026-12-27T10:02:00+08:00'));
// fill 触发 input 事件后防抖计时才开始；暂停后 fill 本身不推进时钟，299ms 断言才成立，
// 且每次 fill 后从该次输入重新计时（第二次 fill 会重置静默期）。
const search = page.getByLabel('搜索');
const sent: string[] = []; // 由探针在请求实际发出时同步 push 查询词
await search.fill('甲');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await search.fill('乙');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await page.clock.runFor(1);
expect(sent).toEqual(['乙']);
```

## 反例

```ts
await search.fill('甲');
await search.fill('乙');
await page.waitForTimeout(1000);
expect(await results.count()).toBeGreaterThan(0);
```

## 例外与不适用条件

没有计时契约的查询用可控响应和自动重试断言即可。服务器过期判断需独立控制服务时间或使用专用测试数据。

## 检查方式与覆盖边界

将防抖改为立即执行或不清理旧定时器，检查第一个或第二个空集断言失败。对竞态另记录先发后至的完成顺序。

此处是测试设计片段，未在仓内接入带防抖契约的业务页面，片段不可直接运行，接入时须补齐时钟安装、探针注入与页面前置状态。
