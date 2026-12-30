# FE-AGT-002 · AI agents must verify target repository stack, versions, and design system before coding

**执行摘要** AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系。

> v1.0.1 · 【强制】 · Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems.

**适用** 宿主 universal；阶段 authoring/delivery；语言 any

**场景信号** AI Coding Agent 接手既有前端项目实施需求开发、缺陷修复与界面改版；通过项目 AGENTS.md 与 Agent Skill 引导改动前环境核对（Step-0）

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-AGT-002 原条款](../references/10-testing-ai-gates.md#fe-agt-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-AGT-002`。

## 执行要求摘录

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。未投用项目只维护当前基线的触发式约定见 `FE-AGT-007`，与 Step-0 分开，不得凭猜测启用。

## 验证方法

人工评审 · 仅人工评审

- 核对变更未擅自更换目标仓库既有包管理器或生成第二份冲突锁文件，也未未经批准新增冗余第三方 UI 库或样式依赖
- 核对新增与修改代码匹配目标仓库实际锁定的框架主版本、TypeScript 严格配置与渲染模式（CSR / SSR / SSG），未混入其他框架惯用法或未支持的语法
- 核对界面改动优先复用了既有基础组件、请求封装与 CSS 设计变量（design tokens），未在局部硬编码平行色板、间距或另起第二套样式体系

**例外** 仅在从零初始化全新空白仓库或获项目所有者明确授权执行技术栈/设计体系迁移时允许建立新基线，且仍须先核验仓库现状与授权边界。

**关联规则** [FE-AGT-005](./FE-AGT-005.md)、[FE-API-004](./FE-API-004.md)、[FE-AGT-001](./FE-AGT-001.md)、[FE-AGT-003](./FE-AGT-003.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-ENG-001](./FE-ENG-001.md)、[FE-AGT-007](./FE-AGT-007.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
