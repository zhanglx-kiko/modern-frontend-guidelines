---
id: FE-SEC-006
titleZh: 为第三方脚本限定权限、数据和退出路径
titleEn: Bound third-party script privileges
summaryEn: Review vendor code, data flows and failure behavior before loading it in a privileged page.
level: 推荐
chapter: '15'
domain: SEC
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - client-runtime
    - ssr
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 埋点、客服窗口、图表 CDN 与标签管理器
sources:
  - key: owasp-third-party
    basis: 页面内第三方脚本可接触页面数据，完整性校验和隔离有不同作用。
    boundary: 子资源完整性只核验指定资源的内容，不能审查运行时数据用途。SRI/CSP/Trusted Types 的具体语法为本条 LX 纵深要求，不冒充 MDN 文档原文。
  - key: lx-engineering-policy
    basis: 对可选脚本记录负责人、触发条件和停用后的核心链路。
    boundary: 支付等必需服务不可用时应明确阻止依赖它的步骤，保留恢复入口。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓没有接入第三方采集服务，实际授权与网络行为需在目标应用验收。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 查明谁能改脚本、隔离形态（同页/跨源沙箱/最小字段转发）与 CSP script-src 配置
    - 复测拒绝与撤回：停采、清队列与监听器、必要时刷新后才算撤回生效，授权带时效
exceptions:
  allowed: true
  summary: 支付等必需服务不可用时应明确阻止依赖它的步骤，保留恢复入口。
  conditions:
    - 仅在策略允许的页面和时机采集获准字段
  approvalAndVerification: 查明谁能改脚本、如何停用及停用后哪些步骤仍能完成。
relatedRules:
  - FE-ENG-003
  - FE-SEC-002
  - FE-PERF-004
  - FE-SEC-007
keywords:
  zh:
    - 第三方脚本
    - 埋点
    - 供应链
    - 完整性
  en:
    - third party script
    - analytics
    - SRI
    - CSP
---

## 正文规定

先列脚本能读取的页面、存储和网络，核实是否可改为最小字段事件或受限框架。同页加载的第三方脚本与自有脚本同权限：可读 DOM、存储并以页面源发请求，「限定权限」不能靠约定实现，须靠隔离手段——优先最小字段事件转发，其次跨源 `iframe sandbox`（脚本确需运行时按需单给 `allow-scripts`，但不得与 `allow-same-origin` 同给：同源内容两者齐备时可自行移除沙箱）；权限策略（Permissions Policy）只能在 iframe 嵌入场景补充收窄强大功能（如摄像头、定位），收窄不了同页第三方脚本读 DOM、存储和发请求的能力，不得把它当作同页脚本的隔离手段。确需同页脚本时按同源代码同等评审。按授权策略延迟加载，拒绝或撤回时停止采集与转发。明确实际执行的下游脚本来源。

撤回授权后已加载脚本无法真正卸载：须停采、清队列与监听器、按厂商 API 删除/停用，无法确认停净时要求刷新页面后才算撤回生效，并记录残留处置。CSP `script-src`（含 nonce/严格动态）与 Trusted Types 作为纵深，限制可执行来源与危险接收点。

对可固定内容的外部资源评估版本锁定和 SRI，跨源资源同时核对 CORS。频繁变化的服务不能靠一个失效摘要维持安全，需检查变更通知、来源策略、隔离和停用方式。可选脚本拒载不得阻塞主流程。

## 原因与典型错误后果

把订单对象原样传给分析服务会把后加的字段一起送出。页面即使删掉入口，已经注册的监听器仍可能继续采集。

## 正例

```js
function recordCheckout(consent, track, itemCount) {
  // consent 须带时效：未授权、已撤回、缺 expiresAt 或已过期的授权一律不得上报。
  // 注意 expiresAt 缺失时 undefined <= Date.now() 为 false，只写过期比较会放行无时效授权。
  if (
    consent?.granted !== true ||
    !Number.isFinite(consent.expiresAt) ||
    consent.expiresAt <= Date.now()
  )
    return;
  if (!Number.isSafeInteger(itemCount) || itemCount < 1) return;
  track('checkout', { size: itemCount > 5 ? 'large' : 'small' });
}
```

## 反例

```js
function recordCheckout(track, order) {
  track('checkout', { ...order, url: location.href });
}
```

## 例外与不适用条件

支付等必需服务不可用时应明确阻止依赖它的步骤，保留恢复入口。仅在策略允许的页面和时机采集获准字段。

## 检查方式与覆盖边界

在测试环境拒绝加载脚本、撤销授权并重复进出页面，检查请求、队列、监听器与主流程。新增订单字段后复查实际外发体。

本仓没有接入第三方采集服务，实际授权与网络行为需在目标应用验收。
