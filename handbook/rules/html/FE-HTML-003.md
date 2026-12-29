---
id: FE-HTML-003
titleZh: 按内容层次组织标题，让页面可以按结构阅读
titleEn: Use headings to expose the page structure
summaryEn: Choose heading levels in the context of the host page. Keep the reading order meaningful when panels collapse or sidebars move.
level: 推荐
chapter: '02'
domain: HTML
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - html
    - javascript
    - typescript
  languageVersion: HTML Living Standard
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 多栏详情、嵌套区块和可复用页面片段
sources:
  - key: whatwg-html-headings
    basis: h1 到 h6 的数字表达标题级别，文档大纲由标题组织。
    boundary: 单一页面主标题是这里的组织建议。
  - key: lx-engineering-policy
    basis: 页面决定子组件标题级别，让内容可以独立重排。
    boundary: 不要求每个布局容器都有标题。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓没有自动判断内容从属关系的检查器，需对照文案和无障碍树。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 只读标题和级别，确认“首次付款”属于“付款记录”。收起付款区再展开，检查“配送地址”仍与付款区平级。
exceptions:
  allowed: true
  summary: 纯布局容器无需人为补标题。
  conditions:
    - 结束深层小节时可以直接回到上一级或更高层级，例如从三级子节回到下一段二级主题。
  approvalAndVerification: 按页面实际目录核对前后两节的关系。
relatedRules:
  - FE-HTML-002
  - FE-A11Y-001
  - FE-CSS-004
keywords:
  zh:
    - 标题层级
    - 页面大纲
    - 文档结构
    - 阅读顺序
  en:
    - heading hierarchy
    - document outline
    - reading order
---

## 正文规定

先写一份不看布局也读得懂的目录。业务页用 `main` 标出主体，主标题交代正在处理的对象，同级区域使用同级标题，展开子主题时逐级深入。用 CSS 调整字号，避免按外观选择标题等级。

复用“付款记录”区块时，由页面提供合适的标题元素或级别。窄屏把摘要移到表格前，应一并核查 DOM 顺序与键盘路径。

## 原因与典型错误后果

每个卡片都自带一级标题，读者就难以从标题列表辨认订单、付款和退款的从属关系。只给一段文本加粗，又会让标题导航跳过整段内容。

## 正例

```html
<main>
  <h1>订单 A17</h1>
  <section>
    <h2>付款记录</h2>
    <h3>首次付款</h3>
    <p>已到账 200 元</p>
  </section>
  <section>
    <h2>配送地址</h2>
    <p>待确认</p>
  </section>
</main>
```

## 反例

```html
<main>
  <div class="title">订单 A17</div>
  <h4>付款记录</h4>
  <h1>首次付款</h1>
  <h5>配送地址</h5>
</main>
```

## 例外与不适用条件

纯布局容器无需人为补标题。结束深层小节时可以直接回到上一级或更高层级，例如从三级子节回到下一段二级主题。

## 检查方式与覆盖边界

只读标题和级别，确认“首次付款”属于“付款记录”。收起付款区再展开，检查“配送地址”仍与付款区平级。

本仓没有自动判断内容从属关系的检查器，需对照文案和无障碍树。
