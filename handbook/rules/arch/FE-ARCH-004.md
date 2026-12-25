---
id: FE-ARCH-004
titleZh: 以消费者行为约束设计系统的变更
titleEn: Review design-system changes through consumers
summaryEn: Trace shared component behavior across consumers, including focus, theming and failure recovery, before rolling out a change.
level: 推荐
chapter: '17'
domain: ARCH
status: active
introducedIn: 0.1.0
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
    - 核对所有消费者和默认行为的差异，说明回退为何能保留业务状态。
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

修改默认行为前找出显式传参与依赖默认值的调用方。选一个常规和一个异常入口做对照，再按影响覆盖余下调用方。发生破坏性变化时明确切换范围、撤回办法与旧入口退出条件。

## 原因与典型错误后果

在桌面弹窗里恢复到触发器看似合理。批量删除会移除触发器，抽屉套弹窗还可能让焦点落到被遮挡的背景。

## 正例

```text
确认框负责打开、关闭、键盘与还焦
订单页提供提交动作和失败信息
列表页在删除成功且原按钮消失时提供下一行或列表标题作为落点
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
