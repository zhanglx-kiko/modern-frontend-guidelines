---
id: FE-ARCH-004
titleZh: 以消费者行为约束设计系统的变更
titleEn: Review design-system changes through consumers
summaryEn: Trace shared component behavior across consumers, including focus, theming and failure recovery, before rolling out a change.
level: 推荐
chapter: '17'
domain: ARCH
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 合并重复弹窗、修改公共组件默认值或替换语义色
sources:
  - key: w3c-aria-apg-dialog
    basis: APG Dialog 模式规定模态弹窗的键盘交互、焦点进入与还焦等消费者可见行为，支撑焦点恢复类契约。
    boundary: 只支撑弹窗类契约，嵌套弹窗与触发器被移除时的落点仍由消费者约定。
  - key: whatwg-html-dialog
    basis: 原生 dialog/showModal 的聚焦与关闭行为是弹窗契约的平台基础。
    boundary: 平台行为不决定业务关闭路径与还焦落点。
  - key: lx-engineering-policy
    basis: 公共契约包含键盘、焦点、状态语义与样式作用域，按消费入口分步验证。
    boundary: 单一业务入口优先局部实现。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 组件快照不能证明各入口的焦点、权限与恢复，需结合消费者走查。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 全量盘点消费者，含依赖默认值的调用方
    - 对照常规与异常入口验证焦点落点与还焦
    - 验证可访问名称与状态语义在各入口一致
exceptions:
  allowed: true
  summary: 单一业务入口优先局部实现。
  conditions:
    - 只有多个消费者共享可说明的行为契约或明确需要统一维护时才上移
  approvalAndVerification: 核对所有消费者和默认行为的差异，说明回退为何能保留业务状态。
relatedRules:
  - FE-CMP-002
  - FE-CSS-003
  - FE-A11Y-001
  - FE-TEST-003
keywords:
  zh:
    - 设计系统
    - 公共组件
    - 跨入口
    - 回归
  en:
    - design system
    - shared component
    - consumer regression
---

## 正文规定

从真实调用方列出输入、事件时机、插槽约束、受控状态、可访问名称、焦点恢复和主题变量。只抽取稳定的共同语义，把订单审批、会员冻结等领域决定留给调用者。避免按页面名堆布尔开关。

修改默认行为前全量盘点调用方（显式传参与依赖默认值的都要列出，抽样不能替代盘点）；行为验证时选一个常规和一个异常入口做对照，再按影响覆盖余下调用方。发生破坏性变化时明确切换范围、撤回办法与旧入口退出条件。

## 原因与典型错误后果

在桌面弹窗里恢复到触发器看似合理。批量删除会移除触发器，抽屉套弹窗还可能让焦点落到被遮挡的背景。

## 正例

```text
消费者契约清单（变更前逐项填写）
组件：确认框；负责打开、关闭、键盘与还焦（APG Dialog 模式）
输入/事件：open、onConfirm、onCancel 的时机与载荷；插槽约束
状态语义：受控/非受控、可访问名称、主题变量作用域
消费者：订单页（提交动作与失败信息）、列表页（删除后原按钮消失时
  提供下一行或列表标题作为还焦落点）、抽屉内嵌套入口
默认行为变更：全量调用方名单（含依赖默认值的）+ 常规/异常对照验证
撤回：切换范围、旧入口退出条件
```

## 反例

```text
通用确认框内读取订单路由并调用审批接口
每新增业务再加一个 isXxxPage 参数
所有关闭路径都聚焦页面第一个按钮
```

## 例外与不适用条件

单一业务入口优先局部实现。只有多个消费者共享可说明的行为契约或明确需要统一维护时才上移。

## 检查方式与覆盖边界

对比名单中的默认、显式与嵌套用法，检查拒绝、取消、成功移除及二次打开。换主题、拉长译文，核对无关页面未被全局选择器改变。

组件快照不能证明各入口的焦点、权限与恢复，需结合消费者走查。
