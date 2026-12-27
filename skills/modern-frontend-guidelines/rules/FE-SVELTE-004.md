# FE-SVELTE-004 · Opt into Svelte bindings only for shared editable values

**执行摘要** 只给允许父子同步编辑的 Svelte 属性声明 $bindable。

> v0.1.0 · 【推荐】 · Expose a narrow bindable value for an input. Keep cancellation separate from submitted state and send explicit commands through callbacks.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Svelte 5.x

**场景信号** 编辑收货人姓名，可取消并回到已保存版本

## 正文规定

在 Runes 组件中，将父级确实需要同步的字段标成 `$bindable`。父级用 `bind:` 连接可编辑的草稿值。取消、应用或发送等动作通过回调交给拥有者，避免子组件直接改写父级保存的业务对象。

## 验证方法

人工评审 · 仅人工评审

- 上层绑定的是草稿字段还是已保存记录？取消后谁负责恢复？

**例外** 纯展示组件只需要普通属性。

**关联规则** [FE-SVELTE-001](./FE-SVELTE-001.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-UX-002](./FE-UX-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SVELTE-004 原条款](../references/04-vue-angular-svelte.md#fe-svelte-004)，读到下一条规则前停止。
