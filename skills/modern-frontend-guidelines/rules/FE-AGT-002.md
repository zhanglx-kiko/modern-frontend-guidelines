# FE-AGT-002 · AI agents must verify target repository stack, versions, and design system before coding

**执行摘要** AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系。

> v1.0.0 · 【强制】 · Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems. Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards.

**适用** 宿主 universal；阶段 authoring/delivery；语言 any

**场景信号** AI Coding Agent 接手既有前端项目实施需求开发、缺陷修复与界面改版；通过项目 AGENTS.md 与 Agent Skill 引导改动前环境核对（Step-0）

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-AGT-002 原条款](../references/10-testing-ai-gates.md#fe-agt-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-AGT-002`。

## 执行要求摘录

**未投用项目只维护当前基线（与 Step-0 分开的触发式约定）。** 启用前必须走确认流程：向项目所有者逐项确认尚未正式投用、原有数据可舍弃、无需支持旧版本，并记录确认结论；任一项未确认或答复含糊时不启用，遵守已有支持承诺与渐进演进（见 `FE-ARCH-002`）。误触发会删掉仍需保留的兼容与迁移路径，代价高，禁止凭“看起来还没上线”自行启用。正式投用、数据须保留或新增外部承诺时重新确认支持和保护范围。在确认前保护数据，不自行增加兼容。

前端按业务版本判断。例如，淘汰一个未投用的表单字段时，核对表单、请求、生成客户端、模拟数据与最终构建包。浏览器支持范围、无障碍要求和仍在使用的离线数据须单独核对。

## 验证方法

人工评审 · 仅人工评审

- 核对适用的产品兼容承诺、三项启用依据与交付包中的旧代码残留，另查数据操作授权
- 核对变更未擅自更换目标仓库既有包管理器或生成第二份冲突锁文件，也未未经批准新增冗余第三方 UI 库或样式依赖
- 核对新增与修改代码匹配目标仓库实际锁定的框架主版本、TypeScript 严格配置与渲染模式（CSR / SSR / SSG），未混入其他框架惯用法或未支持的语法

**例外** 仅在从零初始化全新空白仓库或获项目所有者明确授权执行技术栈/设计体系迁移时允许建立新基线，且仍须先核验仓库现状与授权边界。

**关联规则** [FE-AGT-005](./FE-AGT-005.md)、[FE-API-004](./FE-API-004.md)、[FE-AGT-001](./FE-AGT-001.md)、[FE-AGT-003](./FE-AGT-003.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-ENG-001](./FE-ENG-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
