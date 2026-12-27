---
id: FE-SEC-008
titleZh: 外部链接新窗口打开应显式声明 rel="noopener noreferrer"
titleEn: Explicitly declare rel="noopener noreferrer" when opening external links in a new window
summaryEn: 'Protect external target="_blank" links and window.open calls with an explicit rel="noopener noreferrer" (or the noopener,noreferrer feature string) instead of relying on implicit browser defaults.'
level: 推荐
chapter: '15'
domain: SEC
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
  languages:
    - html
    - typescript
    - javascript
  browserBaseline: '所有现代桌面与移动浏览器'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 外部链接新窗口打开（target="_blank"）与 window.open 外链调用
sources:
  - key: html-noopener
    basis: HTML 区分新窗口 opener 和来源信息的传递。
    boundary: 显式同时设置两项属于本手册的外链策略。
  - key: lx-engineering-policy
    basis: '凌霄版将“新窗口外链显式标注 rel="noopener noreferrer"”确立为推荐级外链策略：现代浏览器对 _blank 已有隐式 noopener，显式声明主要为旧宿主策略明确与控制 Referer 来源传递。'
    boundary: '本条为【推荐】级；跨站外部链接仍应保持显式声明，同源协作弹窗的豁免见例外条件。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '本地规则 lingxiao/no-blank-without-rel 查 JSX target="_blank" 字面量缺 noopener/noreferrer（缺哪个报哪个，spread 与动态 rel 放行），Vue 模板由 vue/no-template-target-blank 查；window.open 特性参数与动态拼接 rel 查不到，仍靠评审。两键均以 warn 提醒、不拦 CI，与本条【推荐】等级对齐，命中靠评审确认。'
  checkers:
    - tool: ESLint
      ruleKey: lingxiao/no-blank-without-rel
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（scripts/eslint-rules/ 本地规则；只查 target 字面量，spread 与动态 rel 放行；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - examples/react-next/src/components/RuleChecklistClient.tsx
    - tool: eslint-plugin-vue
      ruleKey: vue/no-template-target-blank
      configRef: eslint.config.mjs
      optionsSummary: "'warn'（覆盖 fixtures/lint/**/*.vue 与 examples/vue-nuxt/**/*.vue；warn 不拦 CI，靠评审确认）"
      severity: warn
      requireTypeInfo: false
      targetScopes:
        - vue-sfc
      targetPaths:
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-sec-008-blank-rel.tsx
    - fixtures/lint/compliant/fe-sec-008-blank-dynamic-rel.tsx
    - fixtures/lint/violations/fe-sec-008-blank-no-rel.tsx
    - fixtures/lint/compliant/fe-sec-008-template-target-blank.vue
    - fixtures/lint/violations/fe-sec-008-template-target-blank.vue
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）'
exceptions:
  allowed: true
  summary: '仅受控同源协作弹窗存在适用界定说明；跨站外部链接仍应保持显式声明。'
  conditions:
    - '确需通过 window.opener 建立双向通信的严格同源弹窗，经安全评审并实施严格 origin 校验后可按同源协作方案处理；跨站外部链接仍应保持 rel="noopener noreferrer"'
  approvalAndVerification: '涉及同源协作窗口时，须在安全评审记录中写明权限边界，并确认未向跨站目标泄露来源页敏感查询参数。'
relatedRules:
  - FE-SEC-002
  - FE-SEC-009
  - FE-HTML-005
keywords:
  zh:
    - noopener noreferrer
    - 外部链接
    - target _blank
    - window.open
    - 反向标签页劫持
    - 外链新窗口
  en:
    - noopener noreferrer
    - external link
    - target blank
    - window.open
    - reverse tabnabbing
---

## 正文规定

1. **守住外部链接新窗口边界**：
   - 现代 HTML 链接的 `_blank` 在通常情况下已有隐式 `noopener` 行为。为明确旧宿主策略并控制来源传递，本手册采用更严格的显式约定。
   - 所有使用 `target="_blank"` 打开外部站点的 `<a>` 链接，应显式声明 `rel="noopener noreferrer"`；
   - 使用 `window.open(url, '_blank', 'noopener,noreferrer')` 打开外部地址时同样应显式传入 `noopener,noreferrer`，既防止旧宿主环境下外站通过 `window.opener` 操纵来源页，也避免通过 `Referer` 泄露当前页面路径或查询参数中的潜在敏感信息。注意带 `noopener` 时 `window.open` 返回 `null`、调用方拿不到新窗口句柄，不得据此判断打开失败或再写 `opener` 协作逻辑。

## 原因与典型错误后果

外部站点链接漏写 `rel="noopener noreferrer"`，会导致来源页 URL 中可能附带的业务上下文经 `Referer` 外泄，或在旧嵌入式 WebView 中引发反向标签页劫持（reverse tabnabbing）：外站通过 `window.opener` 把来源页导航到仿冒登录页，用户回到原标签时难以察觉。

## 正例

```html
<!-- 外部站点新窗口链接显式声明 rel="noopener noreferrer" -->
<a href="https://example.org/security-reference" target="_blank" rel="noopener noreferrer">
  查看外部安全文档
</a>
```

```ts
// window.open 同样显式传入特性参数；带 noopener 时返回 null，不得据此判失败
export function openExternalReference(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}
```

## 反例

```html
<!-- 违规：外部新窗口链接未显式声明 rel="noopener noreferrer" -->
<a href="https://partner.example/report" target="_blank">打开外部合作页面</a>
```

## 例外与不适用条件

- 仅在明确需要 `window.opener` 双向通信且严格校验同源 `origin` 的站内弹窗场景下，可经安全评审豁免 `noopener`；所有跨站外部链接均不应省略 `rel="noopener noreferrer"`。
- 同源站内链接新窗口打开不强制 `noreferrer`，但显式声明无副作用，统一写法更易评审。

## 检查方式与覆盖边界

- **静态检查切片（`static`，`partial`，`warn`）**：`target="_blank"` 字面量缺 `noopener`/`noreferrer`（缺哪个报哪个）由本地规则 `lingxiao/no-blank-without-rel` 以 `warn` 提醒，Vue 模板由 `vue/no-template-target-blank`（同为 `warn`）查，正反例夹具在 `fixtures/lint/`；带 `{...spread}` 的元素与动态 `rel` 放行。`warn` 不拦 CI，与本条【推荐】等级对齐，命中靠评审确认。
- **人工评审边界（`manual`）**：`window.open` 特性参数、动态拼接的 `rel` 与同源协作豁免的 `origin` 校验查不到，须评审兜底。
