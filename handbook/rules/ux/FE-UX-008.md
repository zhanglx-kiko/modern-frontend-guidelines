---
id: FE-UX-008
titleZh: 按当前任务区分等待、空结果、失败和完成
titleEn: Make loading, empty, failed and completed states unambiguous
summaryEn: Tie feedback to a task and a verified outcome. Distinguish first use from empty filters and temporary failures, then provide an action that can actually help.
level: 推荐
chapter: '13'
domain: UX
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
    - html
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 搜索结果、异步报表、任务列表和局部刷新
sources:
  - key: google-aip-158
    basis: AIP-158 允许在集合结束前返回零条记录，续查令牌决定能否继续翻页。
    boundary: 仅用于采用这种分页契约的接口，具体提示语由业务决定。
  - key: w3c-wcag22-status-messages
    basis: WAI 将结果、等待、进度和错误等无需转移焦点的反馈纳入状态消息讨论。
    boundary: 可编程识别的要求不规定应用必须有固定数量的界面状态。
  - key: lx-engineering-policy
    basis: 用查询与任务状态决定展示内容和下一步，避免由空数组推断请求终态。
    boundary: 只展示实际业务可达状态，不给同步内容额外模拟加载。
verification:
  methods:
    - unit
    - manual
  coverage: partial
  coverageSummary: 单测从正例提取列表提示函数，覆盖筛选、空首末页、续查和失败。恢复动作与数据终态仍需按实际业务核对。
  checkers: []
  fixtures: []
  tests:
    - tests/unit/doc-examples.test.ts
  manualReviewPoints:
    - 尚未查询和查询为空是否被混为一谈？
    - 任务受理、已完成与可交付是否各有准确提示和入口？
exceptions:
  allowed: true
  summary: 不涉及异步或筛选的页面不需要全部状态。
  conditions:
    - 始终有确定内容的静态区块无需人为增加骨架屏和空态。
  approvalAndVerification: 对照实际可达的状态转换逐个验收。
relatedRules:
  - FE-UX-001
  - FE-A11Y-002
  - FE-API-003
  - FE-API-002
  - FE-AGT-003
  - FE-A11Y-005
keywords:
  zh:
    - 加载状态
    - 空状态
    - 首次使用
    - 无结果
    - 任务进度
    - 操作反馈
    - 失败恢复
  en:
    - empty state
    - loading state
    - success feedback
    - progress
    - error recovery
---

## 正文规定

从当前任务和已确认的事实决定反馈。用户第一次进入、等待返回、收到有效结果、结果为空、加载失败与重试恢复可能都显示零行，但允许的下一步不同。

- 尚未发起查询时，提示必要条件。首次无记录时只向有权限的用户提供可用的新建或导入入口。筛选无结果时保留条件并提供调整或清空。
- 等待期间让用户知道哪个区域在更新，保留无关操作。进度不可测时不要虚构百分比。局部失败只影响相应区域，必要的失败信息保持可见直到用户采取措施或恢复。
- 成功时让用户找到新增记录、变更字段或可用文件。后台任务刚受理时提供查看进度的路径，禁止宣告已经完成。恢复后清除过期错误、忙碌状态和失效操作，不抢回用户已经移走的焦点。

## 原因与典型错误后果

筛选后服务器拒绝访问，页面却展示空列表和“新建第一条”。这既会误导用户重复创建，也可能暴露本就不应提供的入口。

## 正例

以下示例只决定只读列表的状态提示。`next` 是适配后契约：AIP-158 原生以空 `next_page_token` 表示结束，经 FE-API-003 的适配层校验后，`next` 为非空续查令牌、结束时为 `null` 或缺省，正例不直接消费原生空串令牌。`firstPage` 表示本次请求从查询起点开始。仅当首个请求已到末尾且没有记录，才据此判断整个查询无结果。实际恢复按钮由页面权限与错误分类决定。

```html
<p role="status" id="list-status"></p>
<button type="button" id="list-retry" hidden>重试查询</button>
```

```js
function describeList(state, reportUnknown = () => {}) {
  if (state.kind === 'idle') return '请选择账期';
  if (state.kind === 'loading') return '正在查询账单…';
  // publicMessage 缺失或为空时给兜底文案，不要把 undefined 显示给用户
  if (state.kind === 'error')
    return state.publicMessage?.trim() ? state.publicMessage : '加载失败，请重试查询';
  if (state.kind !== 'loaded') {
    reportUnknown(state.kind); // 未知状态降级提示并上报（调用方注入并去重），不抛错崩溃渲染
    return '状态暂时无法确认，请重试';
  }
  if (state.rows.length) return '本页显示 ' + state.rows.length + ' 笔';
  if (state.next != null) return '本页暂无账单，可继续加载';
  if (!state.firstPage) return '本页没有更多账单';
  return state.filtered ? '当前条件没有匹配的账单' : '本账期还没有账单';
}

// 最小挂载：文案进 role="status" 状态区，失败时同时给出恢复动作
function renderListStatus(output, retryButton, state, reportUnknown) {
  output.textContent = describeList(state, reportUnknown);
  retryButton.hidden = state.kind !== 'error' && ['idle', 'loading', 'loaded'].includes(state.kind);
}
```

## 反例

```js
const rows = await loadBills().catch(() => []);
message.textContent = rows.length ? '成功' : '暂无数据';
```

## 例外与不适用条件

固定说明和即时本地计算无需模拟等待态。允许沿用旧结果的刷新失败场景按 `FE-UX-001` 标明数据时点，不能把旧内容说成当前结果。

## 检查方式与覆盖边界

单测分别在有无筛选条件下检查空首页、带令牌的空页和后续空末页。业务验收再走一遍“未查询 → 等待 → 无匹配 → 清空后有结果 → 刷新失败 → 重试恢复”。另测权限拒绝和延迟任务。每一步检查数据、计数、状态提示、实际可用动作及焦点。静态截图无法验证恢复动作。
