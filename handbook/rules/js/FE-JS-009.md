---
id: FE-JS-009
titleZh: 按业务语义选择 Promise 并发组合并显式处理每项拒绝
titleEn: Choose Promise concurrency combinators by business semantics and handle every rejection explicitly
summaryEn: 'Handle concurrent Promise failures explicitly: Promise.all when every result is required, Promise.allSettled with every rejected entry inspected when partial success is acceptable. Never pass an async executor to new Promise.'
level: 强制
chapter: '04'
domain: JS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - build
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 多异步请求并发聚合、部分容错与异常传播
sources:
  - key: ecma-promise-combinators
    basis: 'ECMA-262（第 17 版，ECMAScript 2026）27.2.4.1 Promise.all 与 27.2.4.2 Promise.allSettled 精确定义了快速失败并发组合与全量收集 settled 结果的标准语义。'
    boundary: 'Promise.all 遇单项拒绝时并不会自动取消仍在飞行中的其他异步任务，忽略 Promise.allSettled 的 rejected 条目在语法上亦不报错；显式处理拒绝属于工程规约。'
  - key: lx-engineering-policy
    basis: '凌霄版将“并发 Promise 组合按业务语义选型并显式处理拒绝”确立为 JavaScript 运行时强制基线。'
    boundary: '允许对非关键辅助任务在 Promise.allSettled 中执行降级容错，但前提是显式检查并记录 rejected 分支，不得无声丢弃失败信息。'
verification:
  methods:
    - static
    - unit
    - manual
  coverage: partial
  coverageSummary: 'no-async-promise-executor 拦截 async executor（拒绝无人接收、Promise 永不 settle），覆盖 JS/TS/TSX/Vue script 与夹具；Promise 组合选型、中止联动与 rejected 条目处理无法靠静态检查判定，须靠异步失败分支单元测试与评审，空 catch 等静默吞错由 FE-JS-002 切片覆盖。'
  checkers:
    - tool: ESLint
      ruleKey: no-async-promise-executor
      configRef: eslint.config.mjs
      optionsSummary: "'error'（覆盖全部源码块与夹具）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - unit-test-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-js-009-no-async-promise-executor.js
    - fixtures/lint/violations/fe-js-009-no-async-promise-executor.js
  tests:
    - tests/unit/doc-examples.test.ts
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核对并发任务选用 Promise.all（全部成功才采用结果，不能回滚）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求'
    - '核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误'
exceptions:
  allowed: true
  summary: '非关键并发子任务局部降级时仍须处理拒绝。'
  conditions:
    - '主流程之外的非关键旁路任务（如可选统计上报或次要角标加载）可在 Promise.allSettled 中容忍局部失败，但必须显式记录受控错误日志或展示降级状态'
  approvalAndVerification: '并发聚合与拒绝分支须通过单元测试覆盖全部成功、单项失败与全部失败场景。'
relatedRules:
  - FE-JS-002
  - FE-JS-008
  - FE-ASYNC-001
  - FE-JS-004
  - FE-TS-001
keywords:
  zh:
    - Promise并发
    - Promise.all
    - Promise.allSettled
    - 并发拒绝处理
    - 部分成功
    - 并发请求一个失败
  en:
    - promise concurrency
    - promise all
    - promise allSettled
    - concurrent rejection
    - partial success
---

## 正文规定

1. **按业务语义显式选择 `Promise` 并发组合并正确处理拒绝**：
   - 当多个独立异步任务**全部成功才构成有效结果**时，使用 `Promise.all`，并注意单项失败后 `Promise.all` 会立即拒绝，若其余在途请求不应继续消耗资源或产生副作用，应通过共享 `AbortController` 主动取消；
   - 当多个独立异步任务**允许部分成功、部分降级**时，使用 `Promise.allSettled`，并且**必须显式检查每一项的 `status === 'rejected'` 分支**（记录原因、上报指标或向界面输出可感知的局部降级信息）；
   - 启动与挂载拒绝处理须在同一 tick：别先启动一批 Promise、隔一段时间再攒起来等。正例那样同 tick 建好 tasks 数组并立刻交给组合器没问题。启动函数同步抛错须转为拒绝（如用 `async` 回调包裹），避免拒绝无人处理。
   - **禁止 `new Promise(async (resolve, reject) => { ... })`**：`async` executor 里抛的错没人接，外层这个 Promise 还可能永远不 settle。需要异步逻辑就直接写 `async` 函数返回它；真要用 executor，就写普通函数，并把内部 Promise 的拒绝接到 `reject` 上。

**按失败后还需要的结果选组合方式。** 订单和汇率缺一不可时可用 `Promise.all`，任一拒绝后不展示总价。独立的库存和评论可用 `allSettled` 分别显示成功与失败。把两笔写入放进 `all` 无法获得事务性，第一笔失败后第二笔仍可能完成。

## 原因与典型错误后果

- 对互相独立的页面多区块数据加载误用 `Promise.all` 时，一个非核心推荐卡片超时会拖垮整个页面主内容渲染；
- 对 `Promise.allSettled` 只用 `.filter((r) => r.status === 'fulfilled')` 丢弃 `rejected` 条目，会导致接口认证失效、契约变更或服务端 `500` 长期处于“无报错空白列表”状态，线上故障无法及时察觉与定位（静默吞错本身另见 `FE-JS-002`）。

## 正例

```js
export async function loadDashboardPanels(fetchPanel, panelIds, onPartialFailure) {
  // 使用独立编号快照。async 回调也会把任务创建阶段的同步抛错转为拒绝。
  const ids = [...panelIds];
  const tasks = ids.map(async (panelId) => {
    if (typeof panelId !== 'string' || panelId.trim() === '') {
      throw new TypeError('panelId 必须为非空字符串');
    }
    return fetchPanel(panelId);
  });

  // 允许部分区块降级时选用 Promise.allSettled，并显式处理每个 rejected 分支
  const settled = await Promise.allSettled(tasks);
  const loadedPanels = [];
  const failures = [];

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    if (outcome.status === 'fulfilled') {
      loadedPanels.push(outcome.value);
    } else {
      failures.push({ panelId: ids[index], reason: outcome.reason });
    }
  }

  if (failures.length > 0) {
    // 约定 onPartialFailure 不抛错：上报逻辑自己兜底，
    // 别让回调抛错把已成功加载的面板一起丢掉
    onPartialFailure(failures);
  }

  return loadedPanels;
}

// 全部成功才有效时用 Promise.all，任一失败经共享 AbortController 取消其余在途请求
export async function loadOrderTotal(fetchPart, partIds) {
  const controller = new AbortController();
  try {
    const parts = await Promise.all(
      partIds.map(async (id) => fetchPart(id, { signal: controller.signal }))
    );
    return parts.reduce((sum, part) => sum + part.amountCents, 0);
  } catch (error) {
    controller.abort(); // 取消其余在途请求，避免继续消耗资源或产生副作用
    throw error;
  }
}
```

## 反例

```js
export async function loadDashboardPanelsUnsafe(fetchPanel, panelIds) {
  // 违规：只过滤 fulfilled，rejected 条目被静默丢弃，故障信号完全丢失
  const settled = await Promise.allSettled(panelIds.map((id) => fetchPanel(id)));
  return settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
}
```

## 例外与不适用条件

- 主流程之外的非关键旁路任务（如可选统计上报或次要角标加载）可在 `Promise.allSettled` 中容忍局部失败，但必须显式记录受控错误日志或展示降级状态，不得无声丢弃。
- 并发上限（同时启动多少项）是另一件事，见 `FE-JS-004`；组合选型对了不代表启动峰值受控。

## 检查方式与覆盖边界

让一项在创建任务时同步抛错，另一项延迟成功。再用异步拒绝重做一次。检查错误提示、可用分区和迟到的副作用。重新提交前先查已完成项，防止部分成功变成重复写入。

- **行为与人工评审边界（`unit` / `manual`，`partial`）**：静态规则无法判断 `Promise.all` 与 `Promise.allSettled` 是否匹配业务语义，也查不出 `rejected` 条目被过滤丢弃，必须通过异步失败分支单元测试（全部成功、单项失败、全部失败）与代码评审持续校验。
