# FE-ARCH-002 · Choose repository isolation topology by real dependency boundaries and prefer incremental evolution

**执行摘要** 按真实依赖与复用边界选择仓型隔离策略并优先渐进演进。

> v0.1.0 · 【参考】 · Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites.

**适用** 宿主 node/universal；阶段 authoring/build/delivery；语言 any

**场景信号** 单应用向多应用或共享组件库演进时的仓库拓扑选型；存在框架主版本或工具链冲突的存量前端项目渐进迁移

## 正文规定

1. **按真实复用与发布边界选择最轻量的仓型拓扑**：
   - **单一独立工程**：单个业务应用且无对外发包或多端复用需求时，优先使用单根 `package.json` 配合清晰的内部模块分层（见 `FE-ARCH-001`），避免过早引入多层包编排；
   - **Workspace（Monorepo）**：当多个前端应用共享同一套设计系统、接口契约或基础工具库，且需要原子化跨包修改、统一工具链版本与联调验收时，优先使用包管理器原生 Workspace 能力统一管理；
   - **独立子工程隔离**：当同一仓库内并存框架主版本冲突、TypeScript 或编译器插件 peer 范围互斥、或生命周期截然不同的子系统（如新版应用与待下线遗留后台）时，应通过独立目录、独立 `package.json` 与独立权威锁文件隔离安装与构建，**严禁把冲突依赖硬塞进同一根依赖树**。
2. **存量架构改造优先渐进演进而非盲目重写**：
   - 面对高业务复杂度或持续迭代的存量前端项目，优先按路由入口、业务垂直切片或独立组件边界实施渐进替换（绞杀者模式），保证每个阶段都有真实可运行产物、自动化回归基线与明确回滚路径；
   - 在未盘清隐性业务规则与等价验收用例前，慎做冻结业务需求数月的大爆炸式整体重写。
3. **沉淀清晰的架构决策边界**：
   - 仓型调整或引入独立隔离目录时，应在架构文档中注明各子工程的职责归属、各自验证命令、共享契约方式以及临时隔离目录的最终退出条件。

**接手时用一条可回退路径试拆。** 先画出筛选条件从路由到请求再到列表的传递过程，固定旧入口的地址、请求和错误恢复行为。先替换内部解析函数，保留公开调用约定。目录重组与行为改变分开评审。

## 验证方法

人工评审 · 仅人工评审

- 核对引入 Workspace / Monorepo 编排前是否确实存在多应用高频复用共享包的诉求，避免为单一前端应用过早叠加多层构造成本
- 核对存在不可调和的框架大版本、TypeScript 主版本或构建工具冲突的子工程是否采用独立目录与独立锁文件隔离，未通过强装参数或关闭类型检查硬合依赖树
- 核对存量系统升级或架构改造方案是否拆分为可独立交付、可等价验证且支持回滚的渐进切片，而非无验证基线的长周期整体重写

**例外** 本条本身为【参考】级架构选型指引；团队可根据安全权限边界、组织独立发版要求或极小型旧系统清理成本采用不同方案。

**关联规则** [FE-ARCH-001](./FE-ARCH-001.md)、[FE-ENG-001](./FE-ENG-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ARCH-002 原条款](../references/09-engineering-architecture.md#fe-arch-002)，读到下一条规则前停止。
