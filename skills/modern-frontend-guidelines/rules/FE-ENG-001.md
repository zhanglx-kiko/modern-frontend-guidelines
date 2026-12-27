# FE-ENG-001 · Pin supported Node LTS and package manager ranges with a single lockfile for reproducible installs

**执行摘要** 锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装。

> v1.0.0 · 【强制】 · Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, forbid --force or --legacy-peer-deps to mask incompatibilities, and keep framework toolchain versions inside their official compatibility matrix (for example Angular 22).

**适用** 宿主 node/universal；阶段 build/test/delivery；语言 any

**场景信号** 前端工程初始化、依赖升级与跨成员开发环境对齐；CI/CD 流水线干净安装与可复现构建交付；框架工具链兼容矩阵核对（如 Angular 22 的 Node/TypeScript/RxJS 区间）

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-ENG-001 原条款](../references/09-engineering-architecture.md#fe-eng-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-ENG-001`。

## 验证方法

静态检查 + 人工评审（node-script `check-engines-lockfile`） · 部分自动覆盖（需辅以测试/人工评审）

- 核对 package.json 的 engines.node（及 .nvmrc / packageManager）限定在受支持的 Node.js LTS 主版本范围，未使用无上限的 &gt;= 误放行不受支持的奇数或非 LTS 主版本
- 核对同一安装根目录仅提交一份权威锁文件（package-lock.json、pnpm-lock.yaml、yarn.lock 或 bun.lock 之一），不存在多套包管理器锁文件混存
- 核对 CI 配置与本地复现文档使用干净锁文件安装命令（如 npm ci、pnpm install --frozen-lockfile、yarn install --immutable），且严禁出现 --force 或 --legacy-peer-deps

**例外** 仅允许公开发布的通用库包放宽对外兼容的 LTS 主版本并集，或经隔离评审的遗留子工程在独立目录维护独立锁文件；任何场景下均禁止使用 --force 或 --legacy-peer-deps 掩盖依赖不兼容。

**关联规则** [FE-ENG-003](./FE-ENG-003.md)、[FE-ENG-002](./FE-ENG-002.md)、[FE-GATE-002](./FE-GATE-002.md)、[FE-ANG-002](./FE-ANG-002.md)、[FE-ANG-006](./FE-ANG-006.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
