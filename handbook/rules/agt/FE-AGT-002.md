---
id: FE-AGT-002
titleZh: AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系
titleEn: AI agents must verify target repository stack, versions, and design system before coding
summaryEn: 'Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems.'
level: 强制
chapter: '19'
domain: AGT
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - universal
  phases:
    - authoring
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - AI Coding Agent 接手既有前端项目实施需求开发、缺陷修复与界面改版
    - 通过项目 AGENTS.md 与 Agent Skill 引导改动前环境核对（Step-0）
sources:
  - key: agentskills-specification
    basis: 'Agent Skills 开放规范只支撑 SKILL.md 元数据与 references/ 渐进披露的文件组织方式；Step-0 环境核对的强制要求是凌霄版工程治理决策（见下一来源），不由该规范背书。'
    boundary: 'Agent Skills 规范定义技能目录与渐进披露结构，不规定具体前端框架或样式方案；编码前强制核查包管理器、框架版本、既有组件与设计变量并禁止引入平行体系属于凌霄版治理要求。'
  - key: lx-engineering-policy
    basis: '凌霄版 AI 协同强制条款（Step-0 环境核对）：在动笔编写或修改前端代码前核实目标工程真实配置与设计系统，是防止错套技术栈、破坏锁文件与拼凑平行样式体系的首要防线。'
    boundary: '本条规范 AI 协同开发的准备与复用纪律，不限制项目所有者经正式技术评审后主动发起的框架升级或设计体系迁移。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 'AI 在改动前是否真实核对目标仓库配置文件、是否沿用既有包管理器与框架版本以及是否复用现有组件和设计变量，无法单靠静态语法检查器判定，必须通过核对 git diff、依赖清单与交付核查记录人工审查。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对变更未擅自更换目标仓库既有包管理器或生成第二份冲突锁文件，也未未经批准新增冗余第三方 UI 库或样式依赖'
    - '核对新增与修改代码匹配目标仓库实际锁定的框架主版本、TypeScript 严格配置与渲染模式（CSR / SSR / SSG），未混入其他框架惯用法或未支持的语法'
    - '核对界面改动优先复用了既有基础组件、请求封装与 CSS 设计变量（design tokens），未在局部硬编码平行色板、间距或另起第二套样式体系'
    - '核对改动严格限定在任务范围内，未顺手覆盖、回滚或格式化无关模块与他人的未提交工作区内容'
exceptions:
  allowed: true
  summary: '仅在从零初始化全新空白仓库或获项目所有者明确授权执行技术栈/设计体系迁移时允许建立新基线，且仍须先核验仓库现状与授权边界。'
  conditions:
    - '空白新仓库尚无既有 package.json、组件库或设计变量时，应先向项目所有者确认选型后再初始化工程配置'
    - '项目所有者明确授权迁移旧样式体系或替换组件库时，须按约定的模块边界分阶段落地并记录过渡范围，不得擅自扩大迁移面'
  approvalAndVerification: '需在任务说明或架构决策记录中保留新依赖或体系迁移授权依据，并通过代码评审确认变更未引入未授权的平行体系。'
relatedRules:
  - FE-AGT-005
  - FE-API-004
  - FE-AGT-001
  - FE-AGT-003
  - FE-CMP-002
  - FE-ENG-001
  - FE-AGT-007
keywords:
  zh:
    - AI协同
    - 环境核对
    - Step-0
    - 禁止猜测技术栈
    - 复用设计变量
    - 禁止平行体系
  en:
    - ai collaboration
    - preflight verification
    - stack detection
    - design tokens reuse
    - no parallel ui system
    - agentskills
---

## 正文规定

AI Coding Agent 在编写、重构或修复任何前端业务代码之前，**必须先完成改动前环境核对（Step-0）**，以目标仓库真实文件、实际运行版本及有效业务契约为依据，禁止凭猜测或默认偏好直接动笔：

1. **核对包管理器、锁文件与运行环境**：
   - 先读取目标根目录及子工程的 `package.json`、实际锁文件（`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` / `bun.lock`）以及 `engines` / `.nvmrc` / `packageManager`；
   - 严格沿用项目既定包管理器与脚本命令，**未经项目所有者明确批准不得新增第三方依赖、升级主版本或替换锁文件**。
2. **核对框架主版本、编译配置与渲染边界**：
   - 读取 `tsconfig*.json`、构建配置、Lint 配置与真实入口源码，明确项目所处框架及版本（例如原生 TypeScript、React、Vue、Angular、Svelte、Next.js App Router、Nuxt、SvelteKit；具体版本一律以目标仓库锁定文件为准，此处不列版本号以免过期误导）、渲染模式（CSR / SSR / SSG）及浏览器基线；
   - 信息缺失时按保守兼容方式处理，禁止擅自假设目标环境为最高版本，亦不得在旧版或异构项目中套用不兼容的 API。
3. **盘点并复用既有组件库、请求封装与设计变量**：
   - 改动 UI 或新增功能前，先检索仓库既有基础组件、表单控件、状态/API 封装与 CSS 自定义属性（design tokens）；
   - **必须优先复用既有组件与设计变量，严禁私自引入第二套组件库、额外 CSS 原子化框架或在业务样式中硬编码一套脱离主题变量的平行色板与间距体系**；
   - 不应在未核对现有组件的前提下复制一份仅改了类名或颜色的平行封装（如并存 `SearchInput`、`NewSearchInput`、`CustomSearchBox`）；平行封装会让已修复好的焦点管理、键盘支持与 `320px` 重排在新建组件中全部退化。确需新建时在评审中说明差异（既有组件缺失所需无障碍语义或定制交互、且强行加分支会破坏原组件清晰度时，允许新建专用组件并说明未复用原因）。
4. **对照后端契约**。从页面调用追到适配器、生成类型和当前接口定义，核对权限、单位、空值、枚举与写入回执。遇到冲突列出双方路径和待裁决字段，不能偷偷补默认值让页面看起来正常。
5. **守住工作区与指令文件边界**：
   - 优先阅读目标仓库的 `AGENTS.md` 与已配置的 Agent Skill 约束；改动前检查现有工作区差异，不覆盖或清理他人未提交代码。

**用一个真实任务决定复用范围。** 接到“给详情页加删除确认”时，先找列表页已有弹窗，核对标题关联、危险动作、等待中防重、失败保留和关闭还焦。只差按钮文字时传入文案。需要不同权限或批量部分成功时，把业务分支放在调用方。未投用项目只维护当前基线的触发式约定见 `FE-AGT-007`，与 Step-0 分开，不得凭猜测启用。

## 原因与典型错误后果

AI 智能体若跳过环境核对而凭“常见模板”直接生成代码，极易制造难以收拾的工程污染：

- 在原生 CSS 变量驱动的工程里擅自引入 Tailwind 类名或大段内联样式，形成互相打架的两套主题体系，暗黑模式与响应式断点全面失效；
- 在使用 `pnpm-lock.yaml` 的仓库里直接执行 `npm install`，引入冲突的 `package-lock.json` 并污染工作区；
- 在 React 项目里引入与主版本冲突的旧版状态库，或在原生 TypeScript 演示工程中偷偷装入额外 UI 框架，造成包体积激增、风格割裂与高昂评审返工成本。

## 正例

```markdown
### AI 改动前环境核对记录（Step-0）

- **包管理器与锁文件**：根目录存在 `package-lock.json` 与 `engines.node: "^24.15.0"` -> 仅使用 `npm`，不新增依赖。
- **技术栈与渲染模式**：读取 `package.json` 与 `examples/rule-explorer/src/main.ts`，确认为无框架 TypeScript 6.0 strict + Vite 8 客户端应用。
- **既有设计变量与控件**：读取 `examples/rule-explorer/src/styles.css`，复用既有 `--bg-surface`、`--border-hairline`、`--accent-primary`、`--text-primary` 与 `.btn-secondary` 样式；间距沿用该文件中的 `gap: 0.5rem`、`padding: 0.45rem 0.875rem` 等直接声明，不新建平行变量体系。
```

```css
/* 正例：直接复用项目既有语义化设计变量，保持视觉、焦点轮廓与主题一致 */
.rule-reset-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.45rem 0.875rem;
  /* 不带硬编码回退值：token 缺失应暴露为问题，而不是被回退色掩盖 */
  background-color: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-primary);
}
```

## 反例

```ts
// 违规：未核对目标工程为原生 TS + 既有 CSS 变量体系，擅自引入新依赖、硬编码平行色板并绕开项目既有封装
import axios from 'axios'; // 原仓库未使用 axios，却私自新增依赖
import 'bootstrap/dist/css/bootstrap.min.css'; // 引入与原设计体系冲突的第二套样式库

export async function loadRules(): Promise<unknown> {
  const res = await axios.get('/index.json');
  return res.data;
}

export function renderCard(title: string): string {
  // 硬编码平行色值与字体，无视原主题 CSS 变量与既有按钮组件
  return `<div style="background:#1e293b;color:#f8fafc;padding:19px;border-radius:14px">${title}</div>`;
}
```

上述反例在未核对仓库现状的情况下引入了重复网络库与平行 CSS 框架，并用硬编码内联色值彻底破坏了原工程的设计一致性与依赖纪律。

## 例外与不适用条件

- 全新空白仓库（尚无 `package.json`、组件或设计变量）允许在向项目所有者确认选型后创建初始技术栈与设计变量基线。
- 经过项目所有者正式授权的技术栈升级或设计系统迁移任务，可在授权边界内引入目标新体系并按计划清退旧体系，但仍须在动手前核验现状并写清迁移范围。
- 未投用项目只维护当前基线是触发式约定，不是默认例外，见 `FE-AGT-007`；未逐项确认前不启用。

## 检查方式与覆盖边界

- **仅人工审核（`manual-only`）**：是否盲猜技术栈、是否复用既有组件与设计变量属于跨文件工程语义判断，需在代码评审中核对 `package.json`、锁文件变化、样式源码与 AI 交付说明中的环境核对记录。
