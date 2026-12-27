---
id: FE-ARCH-002
titleZh: 按真实依赖与复用边界选择仓型隔离策略并优先渐进演进
titleEn: Choose repository isolation topology by real dependency boundaries and prefer incremental evolution
summaryEn: 'Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites.'
level: 参考
chapter: '17'
domain: ARCH
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - node
    - universal
  phases:
    - authoring
    - build
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 单应用向多应用或共享组件库演进时的仓库拓扑选型
    - 存在框架主版本或工具链冲突的存量前端项目渐进迁移
sources:
  - key: npm-cli-ci
    basis: 'npm CLI 关于 npm ci 与锁文件严格一致性的机制表明，共享同一依赖树的工程要求锁文件与依赖图高度自洽；当多工程存在无法调和的主版本冲突时，应以独立安装边界隔离而非使用强装参数硬合。'
    boundary: 'npm 文档仅定义锁文件与干净安装行为，不规定项目必须采用单包、Workspace 或多仓；仓库拓扑权衡与渐进迁移策略属于凌霄版参考级架构建议。'
  - key: lx-engineering-policy
    basis: '本条定级为【参考】，旨在帮助团队按真实复用边界、发布节奏与依赖冲突成本选择最简单有效的仓型结构，并优先采用可验证、可回滚的渐进演进替代高风险推倒重写。'
    boundary: '本条属于场景化架构权衡参考，不得默认配置为阻断型 CI 门禁；团队须结合组织权限、发布平台与项目生命周期自主裁决。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '单包、Workspace 与独立子工程隔离的拓扑取舍及存量迁移节奏属于架构权衡决策，无法由静态工具判定，需在技术方案评审（RFC/ADR）中对照复用成本、依赖冲突与回滚能力人工评估。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对引入 Workspace / Monorepo 编排前是否确实存在多应用高频复用共享包的诉求，避免为单一前端应用过早叠加多层构造成本'
    - '核对存在不可调和的框架大版本、TypeScript 主版本或构建工具冲突的子工程是否采用独立目录与独立锁文件隔离，未通过强装参数或关闭类型检查硬合依赖树'
    - '核对存量系统升级或架构改造方案是否拆分为可独立交付、可等价验证且支持回滚的渐进切片，而非无验证基线的长周期整体重写'
exceptions:
  allowed: true
  summary: '本条本身为【参考】级架构选型指引；团队可根据安全权限边界、组织独立发版要求或极小型旧系统清理成本采用不同方案。'
  conditions:
    - '当组织安全审计或团队权限边界明确要求各业务线代码库独立授权与独立发布时，优先采用多仓加版本化内部制品库共享公共包'
    - '当旧项目体量极小、核心依赖已停止安全维护且新旧功能可在短周期内完成完整等价验证切换时，经正式评审允许一次性重建'
  approvalAndVerification: '【参考】条款不设阻断审批；涉及仓型变更或大型存量迁移时，建议通过架构决策记录（ADR）明确触发条件、依赖隔离方式与阶段验收基线。'
relatedRules:
  - FE-ARCH-001
  - FE-ENG-001
keywords:
  zh:
    - Monorepo
    - Workspace
    - 独立子工程隔离
    - 渐进演进
    - 存量迁移
    - 仓库拓扑
  en:
    - monorepo
    - workspace
    - subproject isolation
    - incremental evolution
    - legacy migration
    - repository topology
---

## 正文规定

1. **按真实复用与发布边界选择最轻量的仓型拓扑**：
   - **单一独立工程**：单个业务应用且无对外发包或多端复用需求时，优先使用单根 `package.json` 配合清晰的内部模块分层（见 `FE-ARCH-001`），避免过早引入多层包编排；
   - **Workspace（Monorepo）**：当多个前端应用共享同一套设计系统、接口契约或基础工具库，且需要原子化跨包修改、统一工具链版本与联调验收时，优先使用包管理器原生 Workspace 能力统一管理；
   - **独立子工程隔离**：当同一仓库内并存框架主版本冲突、TypeScript 或编译器插件 peer 范围互斥、或生命周期截然不同的子系统（如新版应用与待下线遗留后台）时，建议通过独立目录、独立 `package.json` 与独立权威锁文件隔离安装与构建，避免把冲突依赖硬塞进同一根依赖树（本条为参考级，强装参数禁令见 FE-ENG-001）。
2. **存量架构改造优先渐进演进而非盲目重写**：
   - 面对高业务复杂度或持续迭代的存量前端项目，优先按路由入口、业务垂直切片或独立组件边界实施渐进替换（绞杀者模式），保证每个阶段都有真实可运行产物、自动化回归基线与明确回滚路径；
   - 在未盘清隐性业务规则与等价验收用例前，建议避免冻结业务需求数月的大爆炸式整体重写。
3. **沉淀清晰的架构决策边界**：
   - 仓型调整或引入独立隔离目录时，应在架构文档中注明各子工程的职责归属、各自验证命令、共享契约方式以及临时隔离目录的最终退出条件。

目录重组与行为改变建议分开评审；筛选条件从路由到请求再到列表的状态归属试拆见 FE-ARCH-003，不在本条重复。

## 原因与典型错误后果

- **盲目跟风 Monorepo**：在只有单一 Web 应用的阶段就拆分大量“为了拆而拆”的内部包并引入重型任务编排器，会造成配置重复、构建链路冗长、IDE 类型跳转延迟与新人上手成本陡增；
- **忽视真实依赖冲突**：把依赖 React/Vue/Angular 不同大版本或互斥 TypeScript 版本的子项目强行合并至单一根 `package.json`，往往迫使团队使用 `--legacy-peer-deps`、降级检查或关掉严格类型校验，引发难以定位的运行期故障；
- **无基线推倒重写**：旧系统里沉淀了大量边缘业务判断和历史兼容逻辑，脱离渐进交付的大规模重写常在漫长开发周期中与持续变化的新需求脱节，最终难以切换或上线后爆发大面积回归。

## 正例

各 workspace 应自带 `verify` 脚本，缺失时根验证应失败（不用 `--if-present` 静默跳过，与 FE-GATE-002 防假绿一致；本条为参考级，防假绿的强制要求见 FE-GATE-002）；遗留子工程的 `npm ci` 重装与验证拆开执行，重装成本与破坏性（重建依赖目录）单独安排，不在每次验证时重装。

```json
{
  "name": "commerce-platform-root",
  "private": true,
  "engines": {
    "node": "^24.15.0"
  },
  "workspaces": [
    "packages/contracts",
    "packages/ui-tokens",
    "apps/storefront",
    "apps/merchant-portal"
  ],
  "scripts": {
    "verify:workspace": "npm run verify --workspaces",
    "verify:legacy": "npm --prefix legacy-admin run verify"
  }
}
```

```text
# 渐进演进目录边界示例：
# - packages/* 与 apps/* 共享统一工具链与 Workspace 锁文件，承载稳定公共契约与新业务应用
# - legacy-admin/ 因依赖互斥的旧版框架，以独立目录与独立锁文件隔离，按路由切片逐步迁入 apps/merchant-portal，不混用依赖树
commerce-platform/
  package.json
  package-lock.json
  packages/
    contracts/
    ui-tokens/
  apps/
    storefront/
    merchant-portal/
  legacy-admin/          # 独立隔离，不纳入根 workspaces，迁移完成后整目录退场
    package.json
    package-lock.json
```

## 反例

```json
{
  "name": "single-landing-page-overengineered",
  "private": true,
  "workspaces": [
    "packages/button-color",
    "packages/date-format-one-liner",
    "packages/header-title",
    "apps/legacy-v1-conflicting-ts",
    "apps/modern-v2-latest-ts"
  ],
  "scripts": {
    "install:fix": "npm install --legacy-peer-deps",
    "rewrite:all": "echo 'Freeze features for 6 months and rewrite everything from scratch'"
  }
}
```

上述反例一方面把单个简单站点的零碎函数过度拆成无复用价值的微小包，另一方面又将 TypeScript 与框架版本互斥的新旧系统硬塞进同一个 Workspace，只能靠 `--legacy-peer-deps` 强行安装，并试图在缺乏渐进切换机制的情况下整体推倒重写。

## 例外与不适用条件

- 本条为**【参考】**级实践指南，具体仓型取决于团队人数、跨应用复用频率、CI 构建资源与安全权限隔离要求。
- 若团队已有成熟的多仓发包与自动化版本升级流程，且跨团队独立授权是首要诉求，无需强行合并为单仓 Monorepo。

## 检查方式与覆盖边界

按仓型验收：在干净检出（无 `node_modules`）中逐个子工程按各自锁文件干净安装并跑各自 `verify`，确认共享 workspace 只用根锁文件、独立子工程不依赖根目录的依赖树。再做负向验证：临时改名或删掉某个 workspace 的 `verify` 脚本，根 `verify:workspace` 应明确失败而不是静默跳过；遗留子工程的验证命令单独跑通，迁移退场条件在架构文档中有记录。

- **仅人工审核（`manual-only`）**：仓库拓扑合理性与迁移路径可行性无法通过静态代码检查器判断，应在架构评审（RFC/ADR）中结合依赖版本矩阵、构建耗时与回滚预案共同评估。
