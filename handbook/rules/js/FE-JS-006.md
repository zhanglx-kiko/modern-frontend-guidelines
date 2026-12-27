---
id: FE-JS-006
titleZh: 区分日历日期、时间点和带时区的业务时间
titleEn: Keep dates, instants and zoned schedules distinct
summaryEn: Preserve date-only values without a zone shift. Exchange instants with an offset or explicit epoch unit and use the business time zone for display.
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
    - 生日、预约、跨时区订单和按日筛选
sources:
  - key: ecma-date-parse
    basis: 标准格式未带偏移时，纯日期按 UTC 解析，带时间的形式按本地时间解析。
    boundary: 该规则不保证非标准输入一致。
  - key: ecma-intl-time-zone
    basis: Intl.DateTimeFormat 默认使用宿主时区，timeZone 可显式指定。
    boundary: 格式化无法决定业务日归属。登记为 ECMA-402 13th edition（ECMAScript 2026）正式版，本条只用既有的 timeZone 选项语义。
  - key: lx-engineering-policy
    basis: 日历日期、时间点、带时区预约三分与半开区间查询口径为凌霄版工程约定。
    boundary: 业务日归属与夏令时跳过/重复时刻的处置由业务规则决定，标准不替业务拍板。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '选择器拦截 new Date(日期-only 字符串)（按 UTC 午夜解析、本地差一天），覆盖 JS/TS/TSX/Vue script 与夹具；日历日期与时刻的建模、业务时区换算仍靠评审，本仓未跨时区运行实际预约流程。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（new Date 日期-only 字面量；诊断消息带规则 ID）"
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
    - fixtures/lint/compliant/fe-js-006-new-date.ts
    - fixtures/lint/violations/fe-js-006-new-date.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 让客户端时区分别为 UTC 和洛杉矶，生日始终为 1 月 1 日，示例的上海业务日也应是 2026 年 1 月 1 日。
exceptions:
  allowed: true
  summary: 产品要求按设备当地时间显示时可以使用默认时区。
  conditions:
    - 要标明显示语义，避免将显示文本重新解析为查询条件。
  approvalAndVerification: 确认日期、时间点和当地排期在读写两端含义一致。
relatedRules:
  - FE-API-001
  - FE-SSR-001
  - FE-SSR-008
  - FE-GEN-002
keywords:
  zh:
    - 时区
    - 日期偏移
    - 跨日
    - 夏令时
    - 时间戳
    - 日期筛选
    - 日期差一天
    - 生日差一天
    - 时区差
    - 生日提前
    - 往前一天
    - 日期少一天
    - 日期多一天
    - 日期提前
    - 往后一天
  en:
    - date-only
    - time zone
    - timestamp
    - daylight saving
    - calendar day
---

## 正文规定

生日等日历日期按约定的日历字段传递，不得无故转成午夜时间点。成交瞬间传带 `Z` 或明确偏移的时间，使用时间戳时写明秒或毫秒。按门店日期查询，明确门店时区，起止用半开区间 [当日零点, 次日零点)（按门店时区算），夏令时切换日自然是 23 或 25 小时，别拿固定 24 小时去推。

未来预约若按当地钟表时间履约，需同时保留当地日期时间和约定时区。对夏令时切换时跳过或重复的时刻，按业务规则拒绝或让用户确认。不要用固定 24 小时推算每个本地自然日。

## 原因与典型错误后果

同一个 `2026-01-01` 被解析为 UTC 零点后，在洛杉矶显示成上一年。服务器和客户端若分别取本机默认时区，同一笔记录还会落入不同的日期分组。

## 正例

```js
// 日历日期先校验再绑定：格式与真实日历日都合法才接受
export function parseCalendarDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new TypeError('日期须为 YYYY-MM-DD');
  const [y, m, d] = text.split('-').map(Number);
  // 不用 Date.UTC(y, ...)：年份 0-99 会被映射到 1900-1999
  const probe = new Date(0);
  probe.setUTCFullYear(y, m - 1, d);
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('不是真实日历日');
  }
  return text;
}
export const birthday = parseCalendarDate('2026-01-01'); // 校验后直接绑定到日期控件

// 带时区未来预约：保留当地钟表时间 + 约定时区，不预先折算成固定偏移瞬间
export const appointment = {
  localDateTime: '2026-03-08T03:30:00', // 夏令时跳变后的合法时刻
  timeZone: 'America/New_York'
};
// 履约前校验：不存在的时刻（如同日 02:30，02:00→03:00 跳过）须拒绝或请用户
// 改期；重复时刻（秋季回拨）须让用户选定偏移，不得静默按某一偏移折算。
// validateZonedTime 由时区库/服务端注入，返回 'exists' / 'nonexistent' / 'ambiguous'。
export function assertAppointmentTime(candidate, validateZonedTime) {
  if (validateZonedTime(candidate) !== 'exists') {
    throw new RangeError('当地时刻不存在或重复，须用户确认');
  }
  return candidate;
}
const localDay = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'long'
});
export const bookedDay = localDay.format(new Date('2025-12-31T16:30:00Z'));
```

## 反例

```js
export const birthday = new Date('2026-01-01').toLocaleDateString('en-US', {
  timeZone: 'America/Los_Angeles'
}); // 12/31/2025
export const bookedAt = Date.parse('2026-01-01T00:30:00'); // 依赖运行机器
```

## 例外与不适用条件

产品要求按设备当地时间显示时可以使用默认时区。要标明显示语义，避免将显示文本重新解析为查询条件。

## 检查方式与覆盖边界

让客户端时区分别为 UTC 和洛杉矶，生日始终为 1 月 1 日，示例的上海业务日也应是 2026 年 1 月 1 日。

选择器静态拦截 `new Date(日期-only 字符串)`，正反例夹具在 `fixtures/lint/`。本仓未跨时区运行实际预约流程，需要控制运行环境与业务时区分别核对。
