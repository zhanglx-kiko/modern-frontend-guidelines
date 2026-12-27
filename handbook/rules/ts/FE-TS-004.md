---
id: FE-TS-004
titleZh: 用可选属性表达更新意图，区分省略、清空和赋值
titleEn: Encode omission, clearing and assignment separately
summaryEn: Build a patch by intent. Do not collapse an omitted field, a deliberate null and an empty string into one fallback.
level: 推荐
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
    - ssr
    - client-runtime
    - test
  languages:
    - typescript
  languageVersion: TypeScript 6.0.3
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 编辑表单按需更新字段、区分恢复默认值与显式空串
sources:
  - key: ts-exact-optional
    basis: 启用 exactOptionalPropertyTypes 可让可选属性的写入遵循明示值域。
    boundary: 读取一个可选字段仍须处理缺失。
  - key: lx-engineering-policy
    basis: 依接口契约区分未改、恢复模板、主动清空和赋值。
    boundary: null 和空字符串的含义由双方约定。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未对接真实备注服务，类型检查无法验证远端更新语义。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 分别保持原值、恢复模板、清空、输入新文案。核对发送对象依次缺少 note、含 null、含空串、含新文本，刷新后仍保留各自效果。
exceptions:
  allowed: true
  summary: 整单替换契约可能要求每个字段都出现。
  conditions:
    - 若后端禁止 null 或不区分空串与缺失，应调整类型和界面选项，不能擅自引入第三种编码。
  approvalAndVerification: 审查字段映射表、网络载荷和回读值。
relatedRules:
  - FE-TS-002
  - FE-GEN-001
  - FE-API-001
  - FE-CMP-004
keywords:
  zh:
    - 可选属性
    - 清空字段
    - 增量更新
    - 空字符串
    - 字段缺失
  en:
    - optional property
    - partial update
    - exactOptionalPropertyTypes
    - omitted field
    - null vs undefined
---

## 正文规定

先约定请求体中缺键、`null`、`""` 分别意味着什么。用明确意图构造更新对象，避免把整个表单默认值散入请求。用 `Partial` 描述所有可选字段，不能自动限制哪些字段允许修改。

需要拒绝给可选属性显式赋 `undefined` 时，评估单独启用 `exactOptionalPropertyTypes` 并检查值域是否显式包含它。本仓根应用配置未启用此项，但下游基座 `downstream/tsconfig.base.json` 已启用、供下游 `extends`——手册推荐姿态是随基座开启；下面的构造函数不依赖该开关，开启时同样成立。

## 原因与典型错误后果

保留原值、恢复模板、主动清空和填写新内容是四种操作。`value || null` 会把空串送成恢复模板，在整单更新中还可能覆盖用户从未编辑的字段。

## 正例

```ts
type Edit = { kind: 'keep' } | { kind: 'inherit' } | { kind: 'set'; value: string };
type Patch = { note?: string | null };

export function notePatch(edit: Edit): Patch {
  switch (edit.kind) {
    case 'keep':
      return {};
    case 'inherit':
      return { note: null };
    case 'set':
      return { note: edit.value }; // 空串表示不显示备注
    default:
      return assertNever(edit); // 与 FE-TS-002 穷尽性口径一致，非法 kind 不得静默返回 undefined
  }
}

function assertNever(value: never): never {
  throw new Error(`未知的编辑意图: ${JSON.stringify(value)}`);
}
```

## 反例

```ts
export function notePatch(value?: string) {
  return { note: value || null }; // 未编辑和主动清空都变成恢复模板
}
```

## 例外与不适用条件

整单替换契约可能要求每个字段都出现。若后端禁止 null 或不区分空串与缺失，应调整类型和界面选项，不能擅自引入第三种编码。

## 检查方式与覆盖边界

分别保持原值、恢复模板、清空、输入新文案。核对发送对象依次缺少 note、含 null、含空串、含新文本，刷新后仍保留各自效果。

本仓未对接真实备注服务，类型检查无法验证远端更新语义。
