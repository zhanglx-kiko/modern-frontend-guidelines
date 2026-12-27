# FE-JS-006 · Keep dates, instants and zoned schedules distinct

**执行摘要** 区分日历日期、时间点和带时区的业务时间。

> v1.0.0 · 【强制】 · Preserve date-only values without a zone shift. Exchange instants with an offset or explicit epoch unit and use the business time zone for display.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 生日、预约、跨时区订单和按日筛选

## 正文规定

生日等日历日期按约定的日历字段传递，不得无故转成午夜时间点。成交瞬间传带 `Z` 或明确偏移的时间，使用时间戳时写明秒或毫秒。按门店日期查询，明确门店时区，起止用半开区间 [当日零点, 次日零点)（按门店时区算），夏令时切换日自然是 23 或 25 小时，别拿固定 24 小时去推。

未来预约若按当地钟表时间履约，需同时保留当地日期时间和约定时区。对夏令时切换时跳过或重复的时刻，按业务规则拒绝或让用户确认。不要用固定 24 小时推算每个本地自然日。

## 验证方法

静态检查 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 让客户端时区分别为 UTC 和洛杉矶，生日始终为 1 月 1 日，示例的上海业务日也应是 2026 年 1 月 1 日。

**例外** 产品要求按设备当地时间显示时可以使用默认时区。

**关联规则** [FE-API-001](./FE-API-001.md)、[FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-008](./FE-SSR-008.md)、[FE-GEN-002](./FE-GEN-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-006 原条款](../references/02-javascript-typescript.md#fe-js-006)，读到下一条规则前停止。
