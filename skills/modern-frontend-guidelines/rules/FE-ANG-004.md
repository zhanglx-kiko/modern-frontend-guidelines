# FE-ANG-004 · Use Angular model for editable values and a separate output for confirmation

**执行摘要** Angular 控件用 model 回传值，确认动作单独发出。

> v1.0.1 · 【推荐】 · Bind a writable signal directly to a model input. Keep immediate value changes distinct from commands that require confirmation.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript (TypeScript 6.0 / ES2022+)；框架 Angular 22.x

**场景信号** 分页器、数量步进器和需要二次确认的操作

## 正文规定

子组件能直接调整当前值时，可用 `model` 声明该值。父组件若持有可写信号，在双向绑定中传信号本身。普通单向输入仍读取其当前值。需要确认的写入使用明确的动作输出，避免将模型的每次变化都解释为提交。

`model` 已提供对应的 `Change` 输出，不要再定义同名事件。若父级需要否决变更，使用只读 `input` 配合表达意图的 `output`，由父级决定新值。

## 验证方法

人工评审 · 仅人工评审

- 一次增减是否引起重复请求？父级程序化重置是否也误发了确认操作？

**例外** 单向展示和明确命令均可使用 input 与 output 组合。

**关联规则** [FE-ANG-001](./FE-ANG-001.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-API-002](./FE-API-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ANG-004 原条款](../references/04-vue-angular-svelte.md#fe-ang-004)，读到下一条规则前停止。
