# FE-VUE-003 · Key Vue row groups and pass stable row props

**执行摘要** 为 Vue 的整组行节点设置键，按行传递变化的属性。

> v1.0.0 · 【推荐】 · Key the template when a record renders multiple siblings. Derive row-specific flags in the parent before optimizing large lists.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Vue 3.5.x

**场景信号** 一条发货记录渲染标题与包裹编辑器，支持排序、插入与展开

## 正文规定

一条记录渲染多个兄弟节点时，给 `<template v-for>` 自身设置稳定、唯一的 `:key`，键取 string 或 number（不要用 boolean/symbol 充当身份）。列表稳定身份的跨框架口径见 `FE-CMP-003`，本条是其 Vue 落地。单节点循环则给该节点设键。不要把响应式行对象或会随排序改变的下标当成记录身份。

先用纯 `computed` 准备可见记录，再交给模板。频繁切换选中项时，若子组件只需知道自己是否被选中，可在父级逐行派生布尔值，减少不相关行接收的属性变化。

## 验证方法

静态检查 + 人工评审（eslint-plugin-vue `vue/require-v-for-key`） · 部分自动覆盖（需辅以测试/人工评审）

- 一个记录对应几个兄弟节点？用户编辑的值和展开按钮能否跟着记录一起移动？

**例外** 无状态、无焦点的简单显示列表可按位置就地更新。

**关联规则** [FE-VUE-001](./FE-VUE-001.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-CMP-003](./FE-CMP-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-VUE-003 原条款](../references/04-vue-angular-svelte.md#fe-vue-003)，读到下一条规则前停止。
