# FE-API-004 · Preserve IDs, money, enum values and field presence on the wire

**执行摘要** 往返保留标识、金额、枚举和空值的业务含义。

> v1.0.0 · 【强制】 · Agree on units, precision and omitted versus null fields. Keep identifiers lossless and handle unknown enum values before offering actions.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 typescript/javascript

**场景信号** 含长整型主键、金额字段或部分更新语义的详情与编辑接口

## 正文规定

在请求适配层列清每个字段的传输名称、类型、单位、精度、可空性和读写方向。对照真实服务样本走通“读取 → 修改一项 → 提交 → 回读”，不能只对照 TypeScript 接口。

- 标识按契约保持原值，包括前导零和大小写。超出安全整数范围的 ID 与服务端约定用文本等无损表示，禁止把已经舍入的数字转成字符串补救。
- 金额明确币种和小数位，分开显示格式与提交值。使用最小单位整数时，先确认范围安全。日期要区分日历日、带偏移的时刻与业务时区。
- 部分更新要约定缺字段、`null`、空串、`0` 和 `false` 的差别（缺字段与 `null` 的语义以接口契约本身为准；PATCH 背景可参考 RFC 5789 与 JSON Merge Patch RFC 7396，但不替代契约约定）。枚举新增值可以显示“状态待识别”，但依赖该状态的审批动作须等语义确认后再开放。

## 验证方法

人工评审 · 仅人工评审

- 是否在 JSON 解析之前就约定长 ID 的无损编码？
- 未修改、主动清空、合法零值和未知枚举能否分别识别？

**例外** 不要求所有服务采用同一种序列化方案。

**关联规则** [FE-API-001](./FE-API-001.md)、[FE-GEN-001](./FE-GEN-001.md)、[FE-TS-002](./FE-TS-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-API-004 原条款](../references/06-api-async.md#fe-api-004)，读到下一条规则前停止。
