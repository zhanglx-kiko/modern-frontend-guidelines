# Changelog

本文件记录《现代前端开发手册（凌霄版）》（Modern Frontend Guidelines）的重要演进。格式参考 [Keep a Changelog](https://keepachangelog.com/)，版本号遵循语义化版本约定。

> [!NOTE]
> 当前版本 **`1.0.0`**，尚未打标签或发布 Release；以下为 1.0.0 内容，正式发布日期以标签为准。

## [1.0.0] - 未发布（无标签）

### Fixed

- 修复零依赖安装、Git 可见性与归档校验、生成器参数、来源统计对账和表单恢复。补充订单结果、请求截止时间及浏览器宽松比较边界。新增四份外部依据，来源登记现为 170 条。

### Changed

- 将开发、审核和 AI 任务入口按场景组织，加入离线阅读与本地 PDF 导出。移除桌面编辑器工作区模板和专页，保留文本指引、命令行检查及可运行样板。

### Added

- 二十章 127 条正式规则（67 强制/52 推荐/8 参考）、174 条来源登记、确定性派生与零漂移门禁；AI 入口含 127 张规则卡、信号路由与 lookup 有界查询、框架基座映射、T0-T3 分级与硬触发、必读正文有界提取；阅读路线/图示/渐进采用路径与下游检查器配置包。英文全文与中文逐条对应（generated/handbook.en.md），中英文有出入时以中文为准。新增 5 条推荐规则：CSP 报告模式演进、INP 长任务拆分、离线队列对账、乐观更新回滚呈现、视觉回归基线治理。
- 二十章扩充至 122 条规则，补充异步写入、批量选择、可访问交互、四框架版本边界及 AI 审核方法。新增双语任务实例、规则间导航和业务词检索。
- 新增直接读取手册代码的 Chromium 测试，覆盖邀请表单、排序后选择、选项卡键盘操作和实际文件下载。

- **二十章完整首版规范体系（`handbook/`）**：完成全部 20 个正式章节、22 个受控领域、50 条正式规则（38 条【强制】、9 条【推荐】、3 条【参考】）与 62 条来源登记（61 条经实际打开核验的外部一手资料 + 1 条内部工程决策 `LX`）。
- **确定性派生产物生成与零漂移门禁**：`npm run generate` / `npm run check:generated` 从唯一事实源 `handbook/` 同步生成根目录中文完整手册、`generated/`（规则字典、门禁矩阵、英文规则速查、Explorer 索引与 50 份详情 JSON）、`skills/modern-frontend-guidelines/references/`（11 份离线切片）以及 `site/guide/` 与 `site/en/rule-reference.md`（VitePress 全部 20 章与英文速查页）。
- **静态门禁与正反例探针**：基于 ESLint 10.17.0、typescript-eslint 8.76.0、Stylelint 18.2.0、Prettier 3.10.3、eslint-plugin-react-hooks 7.1.1、eslint-plugin-vue 10.13.0，建立跨 JS / TS / CSS / React TSX / Vue SFC 的配对正反例夹具与普通/`CI=true` 双环境内存探针验证。
- **原生 TypeScript Rule Explorer（`examples/rule-explorer/`）**：覆盖 50 条真实规则加载、20 章筛选、等级/关键字/紧凑编号检索、URL 查询恢复与历史回退、非法 URL 降级、复制规则编号/直达链接、Unicode 码点长度契约校验、异步竞态令牌保护与 320px/1280px 键盘焦点恢复。
- **四大主流框架样板与分层渲染实测**（Next、Nuxt、SvelteKit 含 SSR 并发隔离，Angular 为 CSR 静态预览）：
  - `examples/react-next/`（React 19.3.1 + Next.js 16.5.2 App Router）
  - `examples/vue-nuxt/`（Vue 3.5.47 + Nuxt 4.7.1）
  - `examples/angular/`（Angular 22.3.3 + angular-eslint 22.8.0）
  - `examples/svelte-kit/`（Svelte 5.61.1 + SvelteKit 3.5.2 + `@sveltejs/adapter-node` 6.0.7）
- **正式双语文档站与站内搜索（`site/`）**：基于 VitePress 1.6.4 与自定义中英/规则编号/工具键 MiniSearch 分词器，支持 GitHub Pages 子路径 `/modern-frontend-guidelines/`、稳定 `#fe-xxx-nnn` 规则锚点、320px 移动端导航抽屉与 Chromium 实测验证。
- **独立离线 Agent Skill 与多 AI 模板**：提供完全自包含的 `skills/modern-frontend-guidelines/`（附仓库外临时目录离线断链检验 `npm run verify:skills`）及 `ai/` 下面向 Codex、Antigravity、Claude Code、Cursor、GitHub Copilot、JetBrains Junie 的模板与反例。
- **治理文档**：提供 Apache License 2.0 正式许可文本、本地只读发布准备检查脚本与验证专用 GitHub Actions 工作流。
