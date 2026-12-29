---
id: FE-API-004
titleZh: 往返保留标识、金额、枚举和空值的业务含义
titleEn: Preserve IDs, money, enum values and field presence on the wire
summaryEn: Agree on units, precision and omitted versus null fields. Keep identifiers lossless and handle unknown enum values before offering actions.
level: 强制
chapter: '12'
domain: API
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 含长整型主键、金额字段或部分更新语义的详情与编辑接口
sources:
  - key: rfc-8259-json
    basis: RFC 8259 §6 提醒以二进制双精度交换数字时存在范围和精度限制，§4 讨论对象成员名唯一性。
    boundary: JSON 不指定金额单位、主键类型或缺字段的更新行为。
  - key: lx-engineering-policy
    basis: 按传输契约逐项验证、无损保留与回传，禁止把无法识别的枚举静默映射为可操作状态。
    boundary: 金额可用约定的十进制文本或安全范围内的最小货币单位整数。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 依赖真实接口输入、回显与保存后的服务端权威记录比对。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 是否在 JSON 解析之前就约定长 ID 的无损编码？
    - 未修改、主动清空、合法零值和未知枚举能否分别识别？
exceptions:
  allowed: true
  summary: 不要求所有服务采用同一种序列化方案。
  conditions:
    - 能证明全链路保真的专用编码可使用自己的精度约定。
  approvalAndVerification: 提供客户端、网关及服务端往返边界测试。
relatedRules:
  - FE-API-001
  - FE-GEN-001
  - FE-TS-002
keywords:
  zh:
    - 前后端契约
    - 金额精度
    - 长整型
    - 空值
    - 枚举
    - 部分更新
    - 字段映射
  en:
    - integer precision
    - wire contract
    - unknown enum
    - patch semantics
    - missing fields
---

## 正文规定

在请求适配层列清每个字段的传输名称、类型、单位、精度、可空性和读写方向。对照真实服务样本走通“读取 → 修改一项 → 提交 → 回读”，不能只对照 TypeScript 接口。

- 标识按契约保持原值，包括前导零和大小写。超出安全整数范围的 ID 与服务端约定用文本等无损表示，禁止把已经舍入的数字转成字符串补救。
- 金额明确币种和小数位，分开显示格式与提交值。使用最小单位整数时，先确认范围安全。日期要区分日历日、带偏移的时刻与业务时区。
- 部分更新要约定缺字段、`null`、空串、`0` 和 `false` 的差别（缺字段与 `null` 的语义以接口契约本身为准；PATCH 背景可参考 RFC 5789 与 JSON Merge Patch RFC 7396，但不替代契约约定）。枚举新增值可以显示“状态待识别”，但依赖该状态的审批动作须等语义确认后再开放。

## 原因与典型错误后果

两个相邻订单号转成同一数字，可能把甲的退款提交给乙。把未修改字段补成空串，会在只改备注时一并删除联系人。

## 正例

本接口把不传备注解释为保持原值，`null` 表示清除，空串可保存。记录标识由接口直接给出文本。

```ts
type NoteEdit = { kind: 'keep' } | { kind: 'clear' } | { kind: 'replace'; text: string };
function toPatch(id: string, note: NoteEdit) {
  if (note.kind === 'keep') return { id };
  return { id, note: note.kind === 'clear' ? null : note.text };
}

// 金额用最小单位整数提交（分），显示格式与提交值分开；零是有效值，不得用 || 回退
function toAmountPatch(id: string, amountCents: number) {
  if (!Number.isSafeInteger(amountCents)) throw new Error('金额超出安全整数范围');
  return { id, amountCents };
}

// 未知枚举只显示待识别，不开放依赖该状态的动作
const KNOWN_STATES = new Set(['open', 'paid', 'closed']);
function canApprove(state: string): boolean {
  return KNOWN_STATES.has(state) && state === 'open';
}
```

## 反例

```js
const id = String(JSON.parse('{"id":9007199254740993}').id);
// 二进制双精度解析后得到 "9007199254740992"。
const patch = { id, note: draft.note || '', amount: draft.amount || previous.amount };
const canApprove = state !== 'closed'; // 未识别的新状态也被放行
```

## 例外与不适用条件

有完整范围保证的整数无需一律改成字符串。采用专用编解码时也要让接口文档、客户端、网关、测试夹具和日志脱敏策略一致。

## 检查方式与覆盖边界

使用 `"0007"` 和 `"9007199254740993"` 两个标识。将金额改为零，分别保持和清空备注，再注入未知状态。比对请求原文与回读值，确认未知状态未开放审批。通用 Schema 不能推断这些业务意图。
