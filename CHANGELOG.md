# Changelog

本文件记录《现代前端开发手册（凌霄版）》（Modern Frontend Guidelines）的重要演进。格式参考 [Keep a Changelog](https://keepachangelog.com/)，版本号遵循语义化版本约定。

## [1.0.1](https://github.com/zhanglx-kiko/modern-frontend-guidelines/releases/tag/v1.0.1) - 2026-12-30

### Fixed

- 修正订单提交示例在序列化失败、取消和幂等键到期时的处理，以及离线队列的重试上限、登录恢复和对账顺序。
- 修正菜单的双向 Tab 焦点移动，以及组合框候选清空、恢复、重排和移除后的选择行为。补充对应的 Chromium 回归测试。
- 同步中英文正文示例和下游静态检查配置，补齐 Vue、Svelte 链接检查的正反例。修正首次安装步骤、样板验证范围及检查覆盖统计。

### Changed

- 保留 20 章、138 条规则及原有等级。来源登记增至 187 条。36 条规则有静态检查，涉及 72 条检查器登记、54 个去重键、154 份夹具和 157 个生产目标路径。
- 更新根仓、文档站和样板的依赖锁定，文档站使用 Vite 6.4.6。

### Known issues

- [Nuxt 样板](./examples/vue-nuxt/README.md) 的间接依赖 `tar@7.5.24` 仍有 1 项高危告警。要求零高危依赖的项目应暂缓采用该样板。

## [1.0.0](https://github.com/zhanglx-kiko/modern-frontend-guidelines/releases/tag/v1.0.0) - 2026-12-28

先说最终口径，免得和下面过程里的旧数字混：二十章、**138 条正式规则**（74 条【强制】、56 条【推荐】、8 条【参考】）、**185 条来源登记**（外部 184 条 + 内部工程决策 `LX` 1 条）。这一版是分几步长出来的，中间出现过的 50 条、122 条规则和 62 条、170 条、174 条来源，都是当时的阶段数字，不是现在的数。

### Fixed

- 修了几处安装和校验的问题：没装依赖时也能跑的检查、Git 里文件是否可见、归档校验、生成器参数、来源数量对账，还有表单恢复。
- 补了几处之前没说清的边界：订单结果怎么确认、请求截止时间怎么算、浏览器宽松比较（`==`）的坑。
- 新增四份外部依据，来源登记在那一阶段到了 170 条，后来补到 174 条，又补九条到 183 条，后来再补 Corepack 与滚动恢复两条外部依据，到现在的 185 条。

### Changed

- 开发、审核和 AI 任务的入口按场景重新组织了，离线阅读和本地 PDF 导出也加了进来。
- 桌面编辑器的工作区模板和专页去掉了，保留文本指引、命令行检查和能直接跑的样板。

### Added

- **规则齐了。**补进来的 6 条都是【推荐】：CSP 先报告模式演练再转强制（`FE-SEC-007`）、INP 长任务拆分、离线队列对账、乐观更新失败后怎么回滚呈现、视觉回归基线怎么治理、返回列表时恢复滚动位置（`FE-UX-009`）。
- **英文全文。**138 条规则都有英文版（`generated/handbook.en.md`），和中文逐条对应；两边对不上时以中文为准。
- **给 AI 用的入口。**138 张单条规则卡、按任务信号找规则的路由和 `lookup` 查询、框架基座映射、T0–T3 任务分级与硬触发、卡片标「必读正文」时提取正文的办法，都在离线 Skill 里，不联网也能用。
- **给人读的和能直接上的。**按角色分的阅读路线、图示和存量项目渐进采用的走法在 `docs/reading-and-adoption.md`；想先把检查跑起来的项目，可以直接拿 `downstream/` 的检查器配置包。
- **检查器覆盖扩围。**静态检查从 25 条规则、18 个检查器键扩到 36 条、54 个键（含 Angular/Svelte 子项目键，按 `ruleKey` 去重），正反例夹具从 59 份补到 150 份；新增类型感知键（misused-promises、await-thenable、only-throw-error、switch 穷尽等）、React 纯度五键、Vue 模板键与一批选择器切片，warn 级（prefer-nullish、下标 key、no-unsafe-*、CSS 特异度等）不拦 CI、靠评审确认。下游配置包同步镜像，并补齐 Angular/Svelte 段。
- **派生文件不用手改。**完整手册、规则字典、门禁矩阵、Explorer 数据、Skill 切片和站点章节页都由 `handbook/` 里的源文件生成；改完源头重新生成，检查脚本会把对不上的地方报出来。
- 新增直接读取手册代码的 Chromium 测试，覆盖邀请表单、排序后选择、选项卡键盘操作和实际文件下载。

下面这些是这一版建设过程里陆续落地的东西，数字按当时写、已标注阶段：

- **起步阶段（当时 50 条规则、62 条来源）**：先把二十章的骨架立起来——20 个章节、22 个受控领域、50 条正式规则（38 条【强制】、9 条【推荐】、3 条【参考】）与 62 条来源登记（61 条实际打开核验过的外部一手资料 + 1 条内部工程决策 `LX`）。当时生成的派生文件里有 50 份规则详情 JSON、11 份离线切片，Rule Explorer 当时加载的也是这 50 条。
- **扩充阶段（当时 122 条规则）**：规则扩到 122 条，补了异步写入、批量选择、可访问交互、四框架版本边界和 AI 审核方法；双语任务实例、规则间导航和业务词检索也是这时加的。之后再加上面那 6 条到 128 条，又把捆绑规则拆开（新增 10 条、7 处剥离并入他条），才到现在的 138 条。
- **静态检查与正反例**：基于 ESLint 10.17.0、typescript-eslint 8.76.0、Stylelint 18.2.0、Prettier 3.10.3、eslint-plugin-react-hooks 7.1.1、eslint-plugin-vue 10.13.0，给跨 JS / TS / CSS / React TSX / Vue SFC 的检查配了成对的合规正例与违规反例夹具，并在普通和 `CI=true` 两种环境下验证。
- **原生 TypeScript Rule Explorer（`examples/rule-explorer/`）**：现在加载全部 138 条真实规则，支持 20 章筛选、等级/关键字/紧凑编号检索、URL 查询恢复与历史回退、非法 URL 降级、复制规则编号/直达链接、Unicode 码点长度校验、过期异步结果不覆盖当前状态，以及 320px/1280px 下的键盘焦点恢复。
- **四大主流框架样板与分层渲染实测**（Next、Nuxt、SvelteKit 含 SSR 并发隔离，Angular 为 CSR 静态预览）：
  - `examples/react-next/`（React 19.3.1 + Next.js 16.5.2 App Router）
  - `examples/vue-nuxt/`（Vue 3.5.47 + Nuxt 4.7.1）
  - `examples/angular/`（Angular 22.3.3 + angular-eslint 22.8.0）
  - `examples/svelte-kit/`（Svelte 5.61.1 + SvelteKit 3.5.2 + `@sveltejs/adapter-node` 6.0.7）
- **双语文档站与站内搜索（`site/`）**：基于 VitePress 1.6.4 与自定义中英/规则编号/工具键 MiniSearch 分词器，支持 GitHub Pages 子路径 `/modern-frontend-guidelines/`、稳定的 `#fe-xxx-nnn` 规则锚点、320px 移动端导航抽屉，并用 Chromium 实测过。
- **离线 Agent Skill 与多 AI 模板**：`skills/modern-frontend-guidelines/` 完全自包含（有仓库外临时目录的离线断链检验 `npm run verify:skills`）；`ai/` 下有面向 Codex、Antigravity、Claude Code、Cursor、GitHub Copilot、JetBrains Junie 的模板与使用说明。
- **治理文档**：Apache License 2.0 正式许可文本、本地只读发布准备检查脚本与验证专用 GitHub Actions 工作流。
