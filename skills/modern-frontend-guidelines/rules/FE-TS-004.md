# FE-TS-004 · Encode omission, clearing and assignment separately

**执行摘要** 用可选属性表达更新意图，区分省略、清空和赋值。

> v1.0.0 · 【推荐】 · Build a patch by intent. Do not collapse an omitted field, a deliberate null and an empty string into one fallback.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 typescript (TypeScript 6.0.3)

**场景信号** 编辑表单按需更新字段、区分恢复默认值与显式空串

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-TS-004 原条款](../references/02-javascript-typescript.md#fe-ts-004)，不要仅凭本卡摘录作出结论。

## 执行要求摘录

先约定请求体中缺键、`null`、`""` 分别意味着什么。用明确意图构造更新对象，避免把整个表单默认值散入请求。用 `Partial` 描述所有可选字段，不能自动限制哪些字段允许修改。

## 验证方法

人工评审 · 仅人工评审

- 分别保持原值、恢复模板、清空、输入新文案。核对发送对象依次缺少 note、含 null、含空串、含新文本，刷新后仍保留各自效果。

**例外** 整单替换契约可能要求每个字段都出现。

**关联规则** [FE-TS-002](./FE-TS-002.md)、[FE-GEN-001](./FE-GEN-001.md)、[FE-API-001](./FE-API-001.md)、[FE-CMP-004](./FE-CMP-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TS-004 原条款](../references/02-javascript-typescript.md#fe-ts-004)，读到下一条规则前停止。
