---
id: FE-TS-003
titleZh: 用真实工程检查空值，断言必须有可核对的前提
titleEn: Check nullability in the real project before asserting
summaryEn: Check the effective configuration and source list. Verify values at runtime before dereferencing optional elements or indexed results.
level: 强制
chapter: '05'
domain: TS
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
    - client-runtime
    - test
  languages:
    - typescript
  languageVersion: TypeScript 6.0.3
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 查找 DOM 节点、读取动态索引及排查业务文件逃逸类型检查
sources:
  - key: ts-handbook-everyday-types
    basis: 类型断言与非空断言不改变运行时值。
    boundary: 成功编译不能证明节点存在。
  - key: ts-strict-options
    basis: strict 开启严格检查族，单项设置可覆盖默认选择。
    boundary: 工程必须核对最终生效选项。
  - key: ts-index-access
    basis: noUncheckedIndexedAccess 使未声明键的读取包含 undefined。
    boundary: 该选项须单独核对。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '@typescript-eslint/no-non-null-assertion 开应用源码（rule-explorer、react-next、Vue script 段与夹具），测试块明确 off——tests/ 里非空断言多是夹具前提，开了只会刷屏。确有可核对前提时带理由 eslint-disable 登记。as 断言（as const 等合规用法太多，禁了误报）、tsconfig 覆盖范围查不到，断言前提仍靠评审。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-non-null-assertion'
      configRef: eslint.config.mjs
      optionsSummary: "'error'（只开应用源码，测试块 off）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
      excludedScopes:
        - unit-test-ts
  fixtures:
    - fixtures/lint/compliant/fe-ts-003-narrowed.ts
    - fixtures/lint/violations/fe-ts-003-non-null.ts
    - fixtures/lint/compliant/fe-ts-003-non-null.vue
    - fixtures/lint/violations/fe-ts-003-non-null.vue
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 用 `tsc -p tsconfig.app.json --showConfig` 核对目标文件和选项。分别放入按钮、链接、空容器，只有按钮可被禁用，另外两种须报告结构错误。
exceptions:
  allowed: true
  summary: 同一文档中受模板严格保证的不变量可以集中处理。
  conditions:
    - 确实无法通过控制流表达时，给断言写明保证来源，并用模板变更测试证明前提。跨窗口节点需使用相应窗口的构造器。
  approvalAndVerification: 评审断言前提及其失效时能否被及时发现。
relatedRules:
  - FE-TS-002
  - FE-GATE-002
keywords:
  zh:
    - 严格模式
    - 非空断言
    - 类型断言
    - 索引越界
    - 配置未命中
  en:
    - strict mode
    - non-null assertion
    - strictNullChecks
    - noUncheckedIndexedAccess
    - tsconfig
---

## 正文规定

声称严格类型检查覆盖某个入口前，必须确认该文件在实际 `tsc -p` 项目或框架检查器范围内。检查继承后的 `strict` 和 `strictNullChecks`，另行核对 `noUncheckedIndexedAccess`。本仓根 `tsconfig.json` 已声明 `strict: true` 与 `noUncheckedIndexedAccess: true`（`strictNullChecks` 由 `strict` 族包含），但其 `include` 不含 react-next / vue-nuxt 样板，不能拿它当样板的配置证据；各样板以自身 `tsconfig` 为准（如 react-next 已自带 `strict` 与 `noUncheckedIndexedAccess`）。仍不能由 `strict` 单独推断第三项，核对时以 `tsc -p <项目> --showConfig` 输出的最终选项与文件清单为准。

对可能缺失的值先分支，必要时校验实际节点类型。用外部字符串查普通对象前先判自有属性，`toString`、`constructor` 这类键会读到原型成员，空值回退拦不住。禁止用 `!`、`as` 或查询方法的泛型参数代替存在性和形状检查。异步边界后需要当前节点时，重新查询或核对挂载归属。

## 原因与典型错误后果

改版后“重试”从按钮变成链接，`querySelector<HTMLButtonElement>()!` 仍能编译。写入 `disabled` 也许只给链接加了一个普通属性，用户仍能激活它。

## 正例

```ts
export function disableRetry(root: ParentNode) {
  const node = root.querySelector('[data-retry]');
  // 跨窗口（iframe）节点须用其所属窗口的构造器，当前窗口的 HTMLButtonElement 判断会为假
  const view = node?.ownerDocument.defaultView;
  if (!view || !(node instanceof view.HTMLButtonElement)) throw new Error('缺少重试按钮');
  node.disabled = true;
}

// 索引读取：noUncheckedIndexedAccess 下结果含 undefined，须先分支
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  const first = rows[0];
  if (first === undefined) throw new Error('缺少首行');
  return first.totalCents;
}
export function labelFor(labels: Record<string, string>, key: string): string {
  // 先判自有属性：key 为 'toString'/'constructor' 时 labels[key] 会读到原型上的函数，?? 拦不住
  const label = Object.hasOwn(labels, key) ? labels[key] : undefined;
  return label ?? key;
}
```

## 反例

```ts
export function disableRetry(root: ParentNode) {
  root.querySelector<HTMLButtonElement>('[data-retry]')!.disabled = true;
}
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  return rows[0]!.totalCents; // 空数组时运行期抛错，类型却声称必有值
}
```

## 例外与不适用条件

同一文档中受模板严格保证的不变量可以集中处理。确实无法通过控制流表达时，给断言写明保证来源，并用模板变更测试证明前提。跨窗口节点需使用相应窗口的构造器。

## 检查方式与覆盖边界

用 `tsc -p tsconfig.app.json --showConfig` 核对目标文件和选项。分别放入按钮、链接、空容器，只有按钮可被禁用，另外两种须报告结构错误。

本仓类型门禁覆盖配置指定文件，未校验所有模板和断言前提。

- **静态检查（`static`，`partial`）**：`@typescript-eslint/no-non-null-assertion` 开应用源码（rule-explorer、react-next、Vue script 段与夹具），测试块明确关掉——`tests/` 里非空断言多是夹具前提，开了只会刷屏。确有可核对前提时带理由 `eslint-disable` 登记。`as` 断言、`tsconfig` 覆盖范围查不到，正反例夹具在 `fixtures/lint/`。
