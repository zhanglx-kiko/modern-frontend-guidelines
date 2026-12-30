# FE-ARCH-004 · Review design-system changes through consumers

**执行摘要** 以消费者行为约束设计系统的变更。

> v1.0.1 · 【推荐】 · Trace shared component behavior across consumers, including focus, theming and failure recovery, before rolling out a change.

**适用** 宿主 browser/node/universal；阶段 authoring；语言 any

**场景信号** 合并重复弹窗、修改公共组件默认值或替换语义色

## 正文规定

从真实调用方列出输入、事件时机、插槽约束、受控状态、可访问名称、焦点恢复和主题变量。只抽取稳定的共同语义，把订单审批、会员冻结等领域决定留给调用者。避免按页面名堆布尔开关。

修改默认行为前全量盘点调用方（显式传参与依赖默认值的都要列出，抽样不能替代盘点）；行为验证时选一个常规和一个异常入口做对照，再按影响覆盖余下调用方。发生破坏性变化时明确切换范围、撤回办法与旧入口退出条件。

## 验证方法

人工评审 · 仅人工评审

- 全量盘点消费者，含依赖默认值的调用方
- 对照常规与异常入口验证焦点落点与还焦
- 验证可访问名称与状态语义在各入口一致

**例外** 单一业务入口优先局部实现。

**关联规则** [FE-CMP-002](./FE-CMP-002.md)、[FE-CSS-003](./FE-CSS-003.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-TEST-003](./FE-TEST-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ARCH-004 原条款](../references/09-engineering-architecture.md#fe-arch-004)，读到下一条规则前停止。
