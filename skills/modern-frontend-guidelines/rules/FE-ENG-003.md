# FE-ENG-003 · Evaluate dependencies at their installation boundary

**执行摘要** 按实际安装边界评估依赖和升级。

> v1.0.1 · 【推荐】 · Compare the existing solution, support window, peer constraints, licensing and rollback before changing a lockfile, and verify framework package-import aliases (such as SvelteKit 3

**适用** 宿主 node；阶段 authoring/build/test/delivery；语言 any

**场景信号** 新引入日期库、UI 套件、构建插件或升级框架；框架升级后导入别名变化（如 SvelteKit 3 移除默认 $lib）

## 正文规定

写出要解决的缺口，先试现有平台能力、共享工具和已装包。比较候选的官方来源、维护和安全公告、运行时与同伴依赖、安装脚本、传递依赖、增量包体及许可义务。区分仅用于构建的工具和随产物交付的代码、图标与字体。

升级时定位锁文件归属，检查直接和传递变动。框架升级还要核对导入别名这类工具链配置：SvelteKit 3.x 不再默认提供 `$lib`，未另配别名时继续导入会触发 `module_removed_lib`；可使用相对路径，或确认 `package.json` 已含 `"imports": { "#lib/*": "./src/lib/*" }` 后使用 `#lib/*`，且导入必须带文件扩展名、源文件是 `.ts` 也写 `.js`（如 `#lib/server/rules-service.js`）——省掉扩展名时 `vite build` 能过、`svelte-check` 会报找不到模块。脚手架可代为配置，不能假定所有项目都有映射。把必需的配套升级放在一起，隔开无关格式化。保存可恢复的已知可用组合，按变更说明验证实际入口和产物。遇到许可或支持范围不清，列明待核项再决定能否分发。

## 验证方法

人工评审 · 仅人工评审

- 核对必要性：现有平台能力/已装包为何不够，候选的官方来源与可替代性
- 核对许可与分发：许可证类型、传递依赖许可、随产物交付的代码/图标/字体义务
- 核对维护与安全：维护活跃度、安全公告响应、安装脚本、运行时与同伴依赖

**例外** 独立工具实验可先在隔离环境比较候选。

**关联规则** [FE-ENG-001](./FE-ENG-001.md)、[FE-ENG-002](./FE-ENG-002.md)、[FE-SEC-006](./FE-SEC-006.md)、[FE-ARCH-001](./FE-ARCH-001.md)、[FE-SSR-004](./FE-SSR-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ENG-003 原条款](../references/09-engineering-architecture.md#fe-eng-003)，读到下一条规则前停止。
