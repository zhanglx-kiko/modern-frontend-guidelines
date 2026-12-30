# FE-AGT-005 · Bound generated changes by reuse and impact

**执行摘要** 先查复用和影响范围，再接受生成的改动。

> v1.0.1 · 【强制】 · Locate existing clients, components and design tokens, then compare affected entry points against explicit acceptance criteria.

**适用** 宿主 universal/browser/node；阶段 authoring/test/delivery；语言 any

**场景信号** 在已有工程中用 AI 改造页面、复用组件或调整响应式布局

## 正文规定

主从关系：改动前复用盘点以 `FE-AGT-002`（Step-0）为主条，消费者影响分析以 `FE-ARCH-004` 为主条；本条只管接受生成改动时的审查动作，不重复盘点流程。先记录最近的相似入口。核对组件 API、请求拦截、状态归属、主题变量及锁定版本支持的写法。发现平行客户端、第二个状态仓库、已废弃 API、新依赖或大面积无关改动时，逐项对照需求、既有实现和授权。无法证明必要性时不扩大范围。

静态检查定位重复颜色、内联样式、整页裁剪和被绕开的组件：能用工具查的（重复色值、内联样式、被绕开的组件导入）用项目既有 lint/搜索定位并记录命令，整页裁剪与信息层级靠人工在窄屏与长译文下判定，报告中须注明每项是工具证据还是人工判断。运行时用长译文、窄屏、键盘、深浅主题及相邻入口验证具体后果。人工判断信息层级、冗余卡片、徽章和文案是否干扰任务。记录能复现的遮挡、错误或规范偏差，单列审美建议。

## 验证方法

人工评审 · 仅人工评审

- 核对每处扩大范围的理由、用户授权和受影响入口的回归结果。

**例外** 运行时计算的图表位置可以用内联样式。

**关联规则** [FE-AGT-002](./FE-AGT-002.md)、[FE-ARCH-004](./FE-ARCH-004.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-ENG-003](./FE-ENG-003.md)、[FE-CSS-003](./FE-CSS-003.md)、[FE-A11Y-003](./FE-A11Y-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-AGT-005 原条款](../references/10-testing-ai-gates.md#fe-agt-005)，读到下一条规则前停止。
