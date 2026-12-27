---
id: FE-AGT-005
titleZh: 先查复用和影响范围，再接受生成的改动
titleEn: Bound generated changes by reuse and impact
summaryEn: Locate existing clients, components and design tokens, then compare affected entry points against explicit acceptance criteria.
level: 强制
chapter: '19'
domain: AGT
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - universal
    - browser
    - node
  phases:
    - authoring
    - test
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 在已有工程中用 AI 改造页面、复用组件或调整响应式布局
sources:
  - key: lx-engineering-policy
    basis: 以授权范围、受影响调用方与可复现行为为改动依据，避免将审美偏好作为阻断条件。
    boundary: 运行时计算的图表位置可以用内联样式。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 代码相似度与截图均不足以决定复用价值，需结合真实调用链和任务优先级审查。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核对每处扩大范围的理由、用户授权和受影响入口的回归结果。
exceptions:
  allowed: true
  summary: 运行时计算的图表位置可以用内联样式。
  conditions:
    - 现有组件确实无法满足无障碍或性能要求时，可在授权范围内补能力并验证所有受影响入口
  approvalAndVerification: 例外须经评审确认扩大范围的授权，受影响入口回归结果随交付报告留存。
relatedRules:
  - FE-AGT-002
  - FE-ARCH-004
  - FE-CMP-002
  - FE-ENG-003
  - FE-CSS-003
  - FE-A11Y-003
keywords:
  zh:
    - 重复封装
    - 内联样式
    - 过度重构
    - 裁剪页面
    - 徽章
    - 版本错配
  en:
    - scope creep
    - duplicate client
    - inline style
    - clipping
    - design tokens
---

## 正文规定

主从关系：改动前复用盘点以 `FE-AGT-002`（Step-0）为主条，消费者影响分析以 `FE-ARCH-004` 为主条；本条只管接受生成改动时的审查动作，不重复盘点流程。先记录最近的相似入口。核对组件 API、请求拦截、状态归属、主题变量及锁定版本支持的写法。发现平行客户端、第二个状态仓库、已废弃 API、新依赖或大面积无关改动时，逐项对照需求、既有实现和授权。无法证明必要性时不扩大范围。

静态检查定位重复颜色、内联样式、整页裁剪和被绕开的组件：能用工具查的（重复色值、内联样式、被绕开的组件导入）用项目既有 lint/搜索定位并记录命令，整页裁剪与信息层级靠人工在窄屏与长译文下判定，报告中须注明每项是工具证据还是人工判断。运行时用长译文、窄屏、键盘、深浅主题及相邻入口验证具体后果。人工判断信息层级、冗余卡片、徽章和文案是否干扰任务。记录能复现的遮挡、错误或规范偏差，单列审美建议。

## 原因与典型错误后果

另建客户端可能绕过会话过期处理。为去掉滚动条而裁掉右侧内容，页面宽度断言仍会通过。无条件替换公共按钮会同时改变未纳入需求的表单行为。

## 正例

```text
影响入口清单（示例）：
- 库存列表筛选（本次改造）：复用既有查询客户端与抽屉
- 调拨页筛选（相邻入口，未改）：回归取消/重开/回车次数
- 公共按钮组件（被引用，未改）：核对默认行为未被本次改动改变
改造范围：库存列表的移动筛选
查到既有查询客户端和抽屉 → 复用权限处理与还焦逻辑
对照：列表与调拨页分别检查长仓库名、取消、重开和回车次数
未改：调拨业务规则、主题基线、包管理器
```

## 反例

```text
为库存列表新增请求库和全局状态，顺带重排调拨页
复制一套近似颜色，用 overflow:hidden 截掉提交按钮
只给宽屏截图，要求按个人偏好统一卡片圆角
```

## 例外与不适用条件

运行时计算的图表位置可以用内联样式。现有组件确实无法满足无障碍或性能要求时，可在授权范围内补能力并验证所有受影响入口。

## 检查方式与覆盖边界

检查依赖和公共导出差异，沿引用反查每个消费入口。用原任务与相邻任务分别做正常及失败对照，记录保留或偏离现有实现的依据。

代码相似度与截图均不足以决定复用价值，需结合真实调用链和任务优先级审查。
