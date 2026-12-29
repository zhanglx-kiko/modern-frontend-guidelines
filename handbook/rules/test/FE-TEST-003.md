---
id: FE-TEST-003
titleZh: 按可能出错的位置选择测试层次
titleEn: Choose a test boundary that can expose the failure
summaryEn: Pair pure data cases with component, integration and browser checks for behaviors the lower layer cannot observe.
level: 推荐
chapter: '18'
domain: TEST
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - node
    - browser
  phases:
    - test
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 筛选分页、表单提示、弹窗键盘与跨页批量操作
sources:
  - key: playwright-assertions
    basis: 浏览器断言可等待元素的可见性、焦点或属性达到预期。
    boundary: 真实读屏效果和业务状态仍需其他证据。
  - key: w3c-wai-test-evaluate
    basis: 自动检查不足以确认完整可访问性。
    boundary: 测试分层是工程选择。
  - key: lx-engineering-policy
    basis: 为每种风险选择能观察其后果的测试，不按层数重复同一条成功断言。
    boundary: 纯计算改动可以只用单测证明。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓样板不覆盖下游的分层设计与辅助技术体验，需核对项目用例及运行记录。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 逐个核实每条断言能观察到哪种错误
    - 补查真实设备上未覆盖的行为
    - 补查辅助技术（读屏等）的验证空白并明示未验证部分
exceptions:
  allowed: true
  summary: 纯计算改动可以只用单测证明。
  conditions:
    - 涉及实际布局、焦点或网络集成时，缺少运行环境要明示未验证部分
  approvalAndVerification: 例外须经评审确认分层取舍，并在交付报告中披露未覆盖的设备与辅助技术范围。
relatedRules:
  - FE-TEST-002
  - FE-A11Y-001
  - FE-UX-005
keywords:
  zh:
    - 测试分层
    - 组件测试
    - 集成测试
    - 焦点循环
    - 窄屏
  en:
    - test pyramid
    - component test
    - integration test
    - focus trap
---

## 正文规定

把失败写成用户可见的后果，再选择能使它发生的最低成本环境。用单测验证参数和集合，用组件验证事件、输入和错误关联，用集成测试验证真实适配器与契约，用浏览器验证布局、导航与焦点。只给关键跨层动作补贯通用例。

定位优先用角色、名称和标签。断言操作前的可区分状态，再验证变化和不应变化的邻项。窄屏除了检查文档宽度，还要操作末列、下一步和关闭入口。

## 原因与典型错误后果

只断言数组长度不变，无法发现排序后选中了同名的另一人。模拟 DOM 的焦点切换也无法证明真实 Tab 顺序与遮挡。

## 正例

```text
样本：两个同名客户 C7、C9，仅选 C9
单测 → 排序与翻页后提交集合仍为 [C9]
组件 → 表头混合选择状态随勾选改变
集成 → 请求携带 C9，逐项拒绝可见
浏览器 → 320px 用键盘进入确认框，反向循环、取消，还焦原行
```

## 反例

```text
单测、组件和浏览器各断言“已选 1 项”
所有响应都由同一静态数组提供，未读请求体，也没有检查对象
```

## 例外与不适用条件

纯计算改动可以只用单测证明。涉及实际布局、焦点或网络集成时，缺少运行环境要明示未验证部分。

## 检查方式与覆盖边界

在隔离副本把身份改成行号，或让取消时丢失焦点。对应层必须因选错对象或焦点错误失败，恢复后重跑正常对照。

本仓样板不覆盖下游的分层设计与辅助技术体验，需核对项目用例及运行记录。
