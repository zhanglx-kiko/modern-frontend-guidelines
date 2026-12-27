---
id: FE-JS-002
titleZh: 禁止静默吞错，捕获的异常必须重抛、进入可观测错误态或受控上报
titleEn: Never swallow errors silently; rethrow, surface an observable error state, or report under control
summaryEn: 'Never hide failures behind an empty catch or a silent .catch fallback. Every locally caught exception is rethrown, turned into an observable error or degraded state, or written to controlled error reporting.'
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
    - 异常捕获、拒绝处理与降级恢复
sources:
  - key: lx-engineering-policy
    basis: '凌霄版将“禁止空 catch 与无痕 .catch 静默吞错，局部捕获必须重抛、进入可观测降级态或受控上报”确立为 JavaScript 运行时强制基线。'
    boundary: '允许对非关键辅助任务执行降级容错，但前提是显式记录失败信息，不得无声丢弃。'
verification:
  methods:
    - static
    - unit
    - manual
  coverage: partial
  coverageSummary: 'no-empty（allowEmptyCatch: false）查空 catch、选择器查 .catch(() => {}) 与 .catch(() => null) 静默吞错，两键同开 Vue script 段；only-throw-error 只开应用源码查 throw 非 Error（测试块 off，throw 字符串多是夹具前提）。只写注释的空 catch、.catch(具名空函数)、降级是否可观测仍须评审与测试。'
  checkers:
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
        - vue-sfc
      targetPaths:
        - scripts/generate.mjs
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - examples/vue-nuxt/app/app.vue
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
        - vue-sfc
      targetPaths:
        - scripts/generate.mjs
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - examples/vue-nuxt/app/app.vue
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/only-throw-error'
      configRef: eslint.config.mjs
      optionsSummary: "'error'（只开应用源码与夹具，测试块 off）"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
      excludedScopes:
        - unit-test-ts
  fixtures:
    - fixtures/lint/compliant/fe-js-002-handled-catch.ts
    - fixtures/lint/violations/fe-js-002-swallow-catch.ts
    - fixtures/lint/compliant/fe-js-002-nonempty-catch.ts
    - fixtures/lint/violations/fe-js-002-empty-catch.ts
    - fixtures/lint/compliant/fe-js-002-only-throw-error.ts
    - fixtures/lint/violations/fe-js-002-only-throw-error.ts
  tests:
    - scripts/verify-fixtures.mjs
    - tests/unit/doc-examples.test.ts
  manualReviewPoints:
    - '核对所有 try/catch 与 .catch(...) 分支是否存在空回调或无痕吞错，确认异常要么向上传播、要么进入可观测的降级恢复路径'
exceptions:
  allowed: true
  summary: '非关键任务局部降级时仍须留痕，不得空 catch。'
  conditions:
    - '主流程之外的非关键旁路任务（如可选统计上报或次要角标加载）可容忍局部失败，但必须显式记录受控错误日志或展示降级状态，禁止空 catch {}'
    - '资源清理辅助函数内部确需隔离局部失败时，须已记录受控诊断信息，避免覆盖主业务错误（参见 FE-JS-001）'
  approvalAndVerification: '拒绝与降级分支须通过单元测试覆盖失败场景，评审核对每处捕获的去向。'
relatedRules:
  - FE-JS-001
  - FE-JS-008
  - FE-JS-009
  - FE-TS-001
  - FE-ASYNC-001
keywords:
  zh:
    - 静默吞错
    - 空catch
    - 异常上报
    - 降级恢复
  en:
    - swallowed error
    - empty catch
    - error reporting
    - silent failure
---

## 正文规定

1. **禁止静默吞错**：
   - 严禁编写空的 `catch {}`、`.catch(() => {})` 或无日志无反馈地 `.catch(() => null)` 掩盖异常；
   - 任何被局部捕获的异常必须满足三者之一：向上重新抛出（可包装上下文 `cause`）、进入明确可观测的界面错误/降级恢复态，或写入受控错误上报并附带说明为何可安全降级。

并发组合里丢弃 `rejected` 条目同样是吞错，选型与逐项处理见 `FE-JS-009`；严格相等与判空见 `FE-JS-008`。

## 原因与典型错误后果

到处写 `.catch(() => [])` 或空 `catch {}`，会导致接口认证失效、契约变更或服务端 `500` 长期处于“无报错空白列表”状态，线上故障无法及时察觉与定位。吞错还把“没数据”和“出错了”混成一件事，用户与排障者都无从判断该重试还是该等。

## 正例

```js
export async function loadPanels(fetchPanel, panelIds, reportFailure) {
  try {
    return await Promise.all(panelIds.map(async (id) => fetchPanel(id)));
  } catch (error) {
    // 受控上报后重抛：调用方进错误态，故障信号不丢
    reportFailure({ action: 'loadPanels', error });
    throw error;
  }
}

export async function loadOptionalBadge(fetchBadge, reportFailure) {
  // 非关键旁路可降级，但必须留痕并给出可感知的降级结果
  return fetchBadge().catch((error) => {
    reportFailure({ action: 'loadOptionalBadge', error });
    return { degraded: true, count: null };
  });
}
```

## 反例

```js
export async function loadPanelsUnsafe(fetchPanel, panelIds) {
  try {
    // 违规一：单个接口失败用空 .catch(() => null) 静默吞错，完全丢失故障信号
    const results = await Promise.all(panelIds.map((id) => fetchPanel(id).catch(() => null)));
    return results.filter((item) => item !== null);
  } catch {
    // 违规二：空 catch 块静默吞掉未预期异常
    return [];
  }
}
```

## 例外与不适用条件

- 在资源清理辅助函数内部确需隔离局部失败且已记录受控诊断信息时，允许消化异常避免覆盖主业务错误（参见 `FE-JS-001`），但必须留有可观测处理痕迹，不得以空 `catch {}` 静默忽略。
- 非关键旁路任务降级容错时，仍须显式记录受控错误日志或展示降级状态。

## 检查方式与覆盖边界

- **静态检查（`static`，`partial`）**：空 `catch` 块由显式写死的 `no-empty`（`allowEmptyCatch: false`）拦截，`.catch(...)` 静默吞错只查到 `() => {}` 与 `() => null` 两种写法，两键同开 Vue script 段；`only-throw-error` 只开应用源码查 `throw` 非 Error（测试块关掉），正反例夹具在 `fixtures/lint/`；只写注释的空 `catch` 会被放行、`.catch(具名空函数)` 查不到。
- **行为与人工评审边界（`unit` / `manual`）**：降级是否真的可观测、错误态是否可恢复，须通过异步失败分支单元测试与代码评审校验。
