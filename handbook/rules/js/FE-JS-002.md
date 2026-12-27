---
id: FE-JS-002
titleZh: 默认使用严格相等并规范 Promise 并发与拒绝处理，禁止静默吞错
titleEn: Use strict equality by default and handle Promise concurrency and rejections without silent swallowing
summaryEn: 'Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons. Handle concurrent Promise failures explicitly.'
level: 强制
chapter: '04'
domain: JS
status: active
introducedIn: '0.1.0'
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
    - 常规相等性比较与空值判定
    - 多异步请求并发聚合、部分容错与异常传播
sources:
  - key: eslint-eqeqeq
    basis: 'ESLint 10.17.0 的 eqeqeq smart 选项放行 null 字面量、typeof 和两个同类型字面量的比较。这些是语法豁免。'
    boundary: 'eqeqeq: ["error", "smart"] 属于静态操作符检查且放行范围包含 typeof 与同类型字面量（不仅限于 x == null），同时无法检查 Promise 并发组合选型、中止联动或空 catch 静默吞错等运行期异步语义。'
  - key: ecma-equality-operators
    basis: 'ECMA-262（第 17 版，ECMAScript 2026）7.2.13 IsLooselyEqual 与 7.2.14 IsStrictlyEqual 精确定义了宽松相等的跨类型强制转换（及 null/undefined 彼此对称相等）与严格相等无类型转换的求值规则。'
    boundary: '宽松相等 == 在语言语法上合法；默认禁止触发隐式类型转换的比较属于工程可靠性规约。'
  - key: ecma-ishtmldda
    basis: 'ECMA-262 附录 B.3.6 说明宿主对象的 [[IsHTMLDDA]] 内部槽影响宽松相等与 typeof 等操作。'
    boundary: '浏览器必须支持这一历史行为，不能推广为所有宿主中普通对象的规则。'
  - key: html-all-collection
    basis: 'HTML 标准赋予 HTMLAllCollection 对象 [[IsHTMLDDA]] 内部槽，document.all 是具体例子。'
    boundary: '这一兼容特例不改变普通业务数据中数字零、布尔假和空字符串的判空结果。'
  - key: ecma-promise-combinators
    basis: 'ECMA-262（第 17 版，ECMAScript 2026）27.2.4.1 Promise.all 与 27.2.4.2 Promise.allSettled 精确定义了快速失败并发组合与全量收集 settled 结果的标准语义。'
    boundary: 'Promise.all 遇单项拒绝时并不会自动取消仍在飞行中的其他异步任务，忽略 Promise.allSettled 的 rejected 条目在语法上亦不报错；显式处理拒绝与禁止空 catch 属于工程规约。'
  - key: lx-engineering-policy
    basis: '凌霄版结合前端真实故障案例，将“工程风格默认 === / !==（仅建议在双判 null/undefined 时使用 x == null）+ 并发 Promise 组合显式处理拒绝 + 禁止空 catch 静默吞错”确立为 JavaScript 运行时强制基线。'
    boundary: '允许对非关键辅助任务在 Promise.allSettled 中执行降级容错，但前提是显式检查并记录 rejected 分支，不得无声丢弃失败信息。'
verification:
  methods:
    - static
    - browser
    - unit
    - manual
  coverage: partial
  coverageSummary: '生产 ESLint 10.17.0 的 eqeqeq smart 拦截普通变量宽松比较，但不能保证豁免表达式没有转换；增补 no-empty（allowEmptyCatch: false 显式写死）查空 catch、选择器查 .catch(() => {}) 与 .catch(() => null) 静默吞错。只写注释的空 catch 会被 no-empty 放行、.catch(具名空函数) 查不到，Promise 选型及拒绝处理仍须评审；Chromium 回归覆盖 document.all 和装箱字符串。'
  checkers:
    - tool: ESLint
      ruleKey: eqeqeq
      configRef: eslint.config.mjs
      optionsSummary: "['error', 'smart']（按语法放行 null 字面量、typeof 及同类型字面量比较，不证明没有转换）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - node-js-scripts
        - app-ts
        - unit-test-ts
      targetPaths:
        - scripts/generate.mjs
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
    - tool: ESLint
      ruleKey: no-empty
      configRef: eslint.config.mjs
      optionsSummary: "['error', { allowEmptyCatch: false }]（空 catch 块拦截；只写注释的空 catch 仍放行）"
      severity: error
      requireTypeInfo: false
      requiredOptions:
        allowEmptyCatch: false
      targetScopes:
        - node-js-scripts
        - app-ts
        - unit-test-ts
      targetPaths:
        - scripts/generate.mjs
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（.catch(() => {}) / .catch(() => null) 静默吞错）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - node-js-scripts
        - app-ts
        - unit-test-ts
      targetPaths:
        - scripts/generate.mjs
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-js-002-strict-equality.js
    - fixtures/lint/violations/fe-js-002-loose-equality.js
    - fixtures/lint/compliant/fe-js-002-handled-catch.ts
    - fixtures/lint/violations/fe-js-002-swallow-catch.ts
    - fixtures/lint/compliant/fe-js-002-nonempty-catch.ts
    - fixtures/lint/violations/fe-js-002-empty-catch.ts
  tests:
    - tests/e2e/rule-explorer.real.spec.ts
    - scripts/verify-fixtures.mjs
    - tests/unit/doc-examples.test.ts
  manualReviewPoints:
    - '检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较'
    - '核对并发任务选用 Promise.all（全部成功才采用结果，不能回滚）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求'
    - '核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误'
    - '核对所有 try/catch 与 .catch(...) 分支是否存在空回调或无痕吞错，确认异常要么向上传播、要么进入可观测的降级恢复路径'
exceptions:
  allowed: true
  summary: '仅对不含 HTMLAllCollection 的普通业务值允许使用 x == null 判空或 x != null 判非空。非关键并发子任务局部降级时仍须处理拒绝。'
  conditions:
    - '若值域可能包含带 IsHTMLDDA 内部槽的对象，必须按所需逻辑使用严格双判，不依赖宽松比较'
    - '需要区分 NaN 相等性或 +0/-0 差异时，应使用 Number.isNaN() 或 Object.is() 而非 ==='
    - '主流程之外的非关键旁路任务（如可选统计上报或次要角标加载）可在 Promise.allSettled 中容忍局部失败，但必须显式记录受控错误日志或展示降级状态，禁止空 catch {}'
  approvalAndVerification: '相等性比较由 ESLint eqeqeq smart 规则（含正反例夹具与生产探针）与人工评审共同把关；并发聚合与拒绝分支须通过单元测试覆盖全部成功、单项失败与全部失败场景。'
relatedRules:
  - FE-JS-001
  - FE-TS-001
  - FE-ASYNC-001
  - FE-JS-004
keywords:
  zh:
    - 严格相等
    - eqeqeq
    - 隐式类型转换
    - Promise并发
    - Promise.allSettled
    - 静默吞错
  en:
    - strict equality
    - eqeqeq smart
    - type coercion
    - promise concurrency
    - promise allSettled
    - swallowed error
---

## 正文规定

本条含三部分：严格相等、Promise 并发组合、禁止静默吞错，评审须逐项核对。相等性靠 lint 查，Promise 选型和吞错靠评审与测试，命中一半别漏另一半。

1. **默认使用严格相等（`===` / `!==`），杜绝隐式类型转换比较**：
   - 常规值比较必须使用 `===` 与 `!==`，禁止依赖 `==` / `!=` 触发字符串、布尔与数字之间的隐式类型转换；
   - **普通业务值判空**。排除带 `[[IsHTMLDDA]]` 内部槽的对象后，`value == null` 等价于 `value === null || value === undefined`。判非空的 `value != null` 等价于 `value !== null && value !== undefined`。对可能包含浏览器 `document.all` 的输入，必须使用严格双判。
   - **工具边界**。ESLint 的 `eqeqeq: ['error', 'smart']` 放行与 `null` 字面量比较、`typeof` 比较和两个同类型字面量比较。手册仍要求后两类使用严格比较。数值输入下，`typeof value == new String('number')` 可通过该规则且结果为真，改为 `===` 却为假。
2. **按业务语义显式选择 `Promise` 并发组合并正确处理拒绝**：
   - 当多个独立异步任务**全部成功才构成有效结果**时，使用 `Promise.all`，并注意单项失败后 `Promise.all` 会立即拒绝，若其余在途请求不应继续消耗资源或产生副作用，应通过共享 `AbortController` 主动取消；
   - 当多个独立异步任务**允许部分成功、部分降级**时，使用 `Promise.allSettled`，并且**必须显式检查每一项的 `status === 'rejected'` 分支**（记录原因、上报指标或向界面输出可感知的局部降级信息）；
   - 启动与挂载拒绝处理须在同一 tick：别先启动一批 Promise、隔一段时间再攒起来等。正例那样同 tick 建好 tasks 数组并立刻交给组合器没问题。启动函数同步抛错须转为拒绝（如用 `async` 回调包裹），避免拒绝无人处理。
3. **禁止静默吞错**：
   - 严禁编写空的 `catch {}`、`.catch(() => {})` 或无日志无反馈地 `.catch(() => null)` 掩盖异常；
   - 任何被局部捕获的异常必须满足三者之一：向上重新抛出（可包装上下文 `cause`）、进入明确可观测的界面错误/降级恢复态，或写入受控错误上报并附带说明为何可安全降级。

**按失败后还需要的结果选组合方式。** 订单和汇率缺一不可时可用 `Promise.all`，任一拒绝后不展示总价。独立的库存和评论可用 `allSettled` 分别显示成功与失败。把两笔写入放进 `all` 无法获得事务性，第一笔失败后第二笔仍可能完成。

## 原因与典型错误后果

1. **宽松相等的隐式转换陷阱**：依据 ECMA-262 宽松相等算法，`'' == 0`、`0 == false`、`'0' == false`、`[] == false`、`' \t\n ' == 0` 全部求值为 `true`，而 `null == 0` 却为 `false`。一旦后端字段或表单字符串发生类型变化，`==` 往往把错误分支判定为命中，引发静默逻辑错误。`0`、`false`、`""` 都不宽松等于 `null`。浏览器中的 `document.all` 是例外，它与 `null`、`undefined` 分别宽松相等，严格比较却都不相等。
2. **并发 `Promise` 误用与静默吞错后果**：
   - 对互相独立的页面多区块数据加载误用 `Promise.all` 时，一个非核心推荐卡片超时会拖垮整个页面主内容渲染；
   - 对 `Promise.allSettled` 只用 `.filter((r) => r.status === 'fulfilled')` 丢弃 `rejected` 条目，或到处写 `.catch(() => [])`，会导致接口认证失效、契约变更或服务端 `500` 长期处于“无报错空白列表”状态，线上故障无法及时察觉与定位。

## 正例

```js
export async function loadDashboardPanels(fetchPanel, panelIds, onPartialFailure) {
  // 合规一：eqeqeq smart 允许显式判空 value == null；常规比较一律使用 === / !==
  if (panelIds == null || panelIds.length === 0) {
    return [];
  }
  if (typeof panelIds === 'string') {
    throw new TypeError('panelIds 须为编号数组，传字符串会被逐字拆开');
  }

  // 使用独立编号快照。async 回调也会把任务创建阶段的同步抛错转为拒绝。
  const ids = [...panelIds];
  const tasks = ids.map(async (panelId) => {
    if (typeof panelId !== 'string' || panelId.trim() === '') {
      throw new TypeError('panelId 必须为非空字符串');
    }
    return fetchPanel(panelId);
  });

  // 合规二：允许部分区块降级时选用 Promise.allSettled，并显式处理每个 rejected 分支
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

// 合规三：全部成功才有效时用 Promise.all，任一失败经共享 AbortController 取消其余在途请求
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
export async function loadDashboardPanelsUnsafe(fetchPanel, panelIds, statusCode) {
  // 违规一：宽松比较引发隐式类型转换（如 '' == 0、'0' == false）
  if (statusCode == 0 || panelIds.length == false) {
    return [];
  }

  try {
    // 违规二：单个非关键接口失败用空 .catch(() => null) 静默吞错，完全丢失故障信号
    const results = await Promise.all(panelIds.map((id) => fetchPanel(id).catch(() => null)));
    return results.filter((item) => item != false);
  } catch {
    // 违规三：空 catch 块静默吞掉未预期异常
    return [];
  }
}
```

## 例外与不适用条件

- 对任意宿主对象要求精确判空时，不能用 `typeof value === "undefined"` 替代严格双判，浏览器中 `typeof document.all` 也返回 `"undefined"`。
- 比较 `NaN`（`NaN === NaN` 为 `false`）或需要区分 `+0` 与 `-0` 时，应采用 `Number.isNaN(value)` 或 `Object.is(a, b)`。
- 在资源清理辅助函数内部确需隔离局部失败且已记录受控诊断信息时，允许消化异常避免覆盖主业务错误（参见 `FE-JS-001`），但必须留有可观测处理痕迹，不得以空 `catch {}` 静默忽略。

## 检查方式与覆盖边界

让一项在创建任务时同步抛错，另一项延迟成功。再用异步拒绝重做一次。检查错误提示、可用分区和迟到的副作用。重新提交前先查已完成项，防止部分成功变成重复写入。

- **静态检查（`static`，`partial`）**：本仓已在 `eslint.config.mjs` 启用 `eqeqeq: ['error', 'smart']`，并在 `fixtures/lint/` 登记正反例夹具、`scripts/verify-fixtures.mjs` 生产配置探针及 `tests/unit/doc-examples.test.ts` 生产配置实测（精确验证 `x == null`、`typeof` 比较、同类型字面量比较均被 `smart` 放行，而普通变量宽松比较由目标键 `eqeqeq` 精确拦截）。
- **行为与人工评审边界（`manual`）**：静态规则仅覆盖相等性操作符且不会拦截 `typeof x == 'string'` 或同类型字面量 `==`，也无法判断 `Promise.all` 与 `Promise.allSettled` 是否匹配业务语义；`.catch(...)` 静默吞错只查到 `() => {}` 与 `() => null` 两种写法，空 `catch` 块由显式写死的 `no-empty`（`allowEmptyCatch: false`）拦截，只写注释的空 `catch` 会被放行、`.catch(具名空函数)` 查不到，必须通过异步失败分支单元测试与代码评审持续校验。
