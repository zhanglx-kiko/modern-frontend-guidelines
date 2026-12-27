# FE-TEST-003 · Choose a test boundary that can expose the failure

**执行摘要** 按可能出错的位置选择测试层次。

> v1.0.0 · 【推荐】 · Pair pure data cases with component, integration and browser checks for behaviors the lower layer cannot observe.

**适用** 宿主 node/browser；阶段 test；语言 any

**场景信号** 筛选分页、表单提示、弹窗键盘与跨页批量操作

## 正文规定

把失败写成用户可见的后果，再选择能使它发生的最低成本环境。用单测验证参数和集合，用组件验证事件、输入和错误关联，用集成测试验证真实适配器与契约，用浏览器验证布局、导航与焦点。只给关键跨层动作补贯通用例。

定位优先用角色、名称和标签。断言操作前的可区分状态，再验证变化和不应变化的邻项。窄屏除了检查文档宽度，还要操作末列、下一步和关闭入口。

## 验证方法

人工评审 · 仅人工评审

- 逐个核实每条断言能观察到哪种错误
- 补查真实设备上未覆盖的行为
- 补查辅助技术（读屏等）的验证空白并明示未验证部分

**例外** 纯计算改动可以只用单测证明。

**关联规则** [FE-TEST-002](./FE-TEST-002.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-UX-005](./FE-UX-005.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TEST-003 原条款](../references/10-testing-ai-gates.md#fe-test-003)，读到下一条规则前停止。
