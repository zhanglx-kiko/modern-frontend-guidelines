---
id: FE-TS-003
titleZh: 用真实工程检查空值，断言必须有可核对的前提
titleEn: Check nullability in the real project before asserting
summaryEn: Check the effective configuration and source list. Verify values at runtime before dereferencing optional elements or indexed results.
level: 强制
chapter: '05'
domain: TS
status: active
introducedIn: 0.1.0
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
    - manual
  coverage: manual-only
  coverageSummary: 本仓类型门禁覆盖配置指定文件，未校验所有模板和断言前提。
  checkers: []
  fixtures: []
  tests: []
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

声称严格类型检查覆盖某个入口前，必须确认该文件在实际 `tsc -p` 项目或框架检查器范围内。检查继承后的 `strict` 和 `strictNullChecks`，另行核对 `noUncheckedIndexedAccess`。本仓应用开启三项，不能由 `strict` 单独推断第三项。

对可能缺失的值先分支，必要时校验实际节点类型。禁止用 `!`、`as` 或查询方法的泛型参数代替存在性和形状检查。异步边界后需要当前节点时，重新查询或核对挂载归属。

## 原因与典型错误后果

改版后“重试”从按钮变成链接，`querySelector<HTMLButtonElement>()!` 仍能编译。写入 `disabled` 也许只给链接加了一个普通属性，用户仍能激活它。

## 正例

```ts
export function disableRetry(root: ParentNode) {
  const node = root.querySelector('[data-retry]');
  if (!(node instanceof HTMLButtonElement)) throw new Error('缺少重试按钮');
  node.disabled = true;
}
```

## 反例

```ts
export function disableRetry(root: ParentNode) {
  root.querySelector<HTMLButtonElement>('[data-retry]')!.disabled = true;
}
```

## 例外与不适用条件

同一文档中受模板严格保证的不变量可以集中处理。确实无法通过控制流表达时，给断言写明保证来源，并用模板变更测试证明前提。跨窗口节点需使用相应窗口的构造器。

## 检查方式与覆盖边界

用 `tsc -p tsconfig.app.json --showConfig` 核对目标文件和选项。分别放入按钮、链接、空容器，只有按钮可被禁用，另外两种须报告结构错误。

本仓类型门禁覆盖配置指定文件，未校验所有模板和断言前提。
