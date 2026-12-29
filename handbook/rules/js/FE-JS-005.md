---
id: FE-JS-005
titleZh: 按约定精度处理金额，守住安全整数边界
titleEn: Respect monetary precision and safe integer limits
summaryEn: Agree on scale and rounding before computation. Check both inputs and results and preserve large identifiers as strings.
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
    - 交易明细、金额合计、大整数编号以及前后端精度协商
sources:
  - key: ecma-numeric-precision
    basis: Number 安全整数的绝对值不超过 2 的 53 次方减一。
    boundary: 只能判定当前 Number，无法恢复解析前已丢失的位数。
  - key: lx-engineering-policy
    basis: 按单位、精度和舍入契约处理金额，最终金额由权威业务端确认。
    boundary: 币种精度与舍入阶段由具体业务确定。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'no-loss-of-precision 拦截转换为 JavaScript Number 时会丢失精度的数字字面量，不按是否超过 Number.MAX_SAFE_INTEGER 一概判断；覆盖 JS/TS/TSX/Vue script 与夹具。金额精度策略、大编号字符串往返与后端精度协商仍靠评审与测试，本仓未验证支付实现。'
  checkers:
    - tool: ESLint
      ruleKey: no-loss-of-precision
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
    - fixtures/lint/compliant/fe-js-005-no-loss-of-precision.ts
    - fixtures/lint/violations/fe-js-005-no-loss-of-precision.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 检查 29 分乘 3 得到 87 分，最大安全整数乘 2 被拒绝。让相邻大编号往返一次，确认字符串逐位一致。
exceptions:
  allowed: true
  summary: 近似值可用于纯展示的趋势图。
  conditions:
    - 估算值应有明确标识，结算、校验与提交仍以约定精度的权威结果为准。
  approvalAndVerification: 与接口方共同核对输入单位和边界样本。
relatedRules:
  - FE-API-001
  - FE-TS-002
  - FE-GEN-002
keywords:
  zh:
    - 金额精度
    - 浮点误差
    - 大整数
    - 舍入
    - 分转元
    - 订单号
    - 金额计算
    - 浮点数金额
    - 多出小数
    - 金额小数
    - 小数位数
    - 差一分钱
  en:
    - currency precision
    - floating point
    - safe integer
    - rounding
    - large ID
---

## 正文规定

先确定币种、最小计量单位、舍入方式和阶段。使用整数最小单位时，输入、中间值和结果均须在安全范围内。涉及税率、分摊或超范围金额时，按协议使用精确十进制实现或服务端计算。显示舍入后的文本不得回流计价。

不参与运算的长编号从传输开始就用字符串。禁止先转成 `Number` 再试图用字符串或 `BigInt` 找回精度。

## 原因与典型错误后果

二进制浮点不能精确表示许多十进制小数。`0.1 + 0.2 === 0.3` 得到假，展示成两位小数也不会修复原始计算。两个不同订单号若在解析时合并成同一个数，选择记录都可能出错。

## 正例

```js
// 同一币种，接口已将每笔单价表示为整数分。
export function lineTotalCents(priceCents, quantity) {
  if (
    !Number.isSafeInteger(priceCents) ||
    priceCents < 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    throw new RangeError('invalid line');
  }
  const total = priceCents * quantity;
  if (!Number.isSafeInteger(total)) throw new RangeError('total out of range');
  return total;
}
```

## 反例

```js
export function toLine(orderId, yuan) {
  return { id: Number(orderId), cents: Math.trunc(yuan * 100) };
}
// '9007199254740993' 与前一编号混同，0.29 元可能只剩 28 分。
```

## 例外与不适用条件

近似值可用于纯展示的趋势图。估算值应有明确标识，结算、校验与提交仍以约定精度的权威结果为准。

## 检查方式与覆盖边界

检查 29 分乘 3 得到 87 分，最大安全整数乘 2 被拒绝。让相邻大编号往返一次，确认字符串逐位一致。

`no-loss-of-precision` 静态拦截转换为 JavaScript `Number` 时会丢失精度的数字字面量，不会把所有超过 `Number.MAX_SAFE_INTEGER` 的字面量一概判为有损；正反例夹具在 `fixtures/lint/`。本仓未验证任何支付实现，示例仅覆盖同币种整数乘法，金额策略仍靠评审。
