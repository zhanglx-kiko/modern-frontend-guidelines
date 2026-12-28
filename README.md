# 现代前端开发手册（凌霄版）

**简体中文** · [English](./README_EN.md)

**面向前端研发工程师、工程质量治理团队与 AI Coding Agent 的可执行现代前端开发规约。**

- **英文名称**：Modern Frontend Guidelines
- **首个正式版** [`v1.0.0`](https://github.com/zhanglx-kiko/modern-frontend-guidelines/releases/tag/v1.0.0) · 2026-12-28
- **仓库地址**：https://github.com/zhanglx-kiko/modern-frontend-guidelines
- **许可证** [Apache License 2.0](./LICENSE) · [发布边界](./docs/architecture-and-decisions.md#2-开源许可证与发布边界)

---

## 从手头任务开始

直接打开[中文手册](./现代前端开发手册（凌霄版）.md)、[英文全文](./generated/handbook.en.md)或[英文速查](./generated/rule-reference.en.md)，按规则编号检索。阅读、审核和复制文本指引均无需安装工具。离线可单独保存中文手册，保留场景跳转时请同时保留仓库目录结构。

- **做页面**。从[场景指南](./site/scenarios.md)选择任务。例如列表换条件后显示旧结果，查 `FE-ASYNC-001`，先让后发请求返回，再让先发请求失败，检查列表、错误和加载状态。
- **准备交付或独立审核**。使用场景页末尾的开发清单和审核清单，对照[运行样板](./site/examples.md)区分实测与待验证项。
- **交给 AI**。从[九类任务提示词](./skills/modern-frontend-guidelines/workflows.md)选一段，填入技术栈、授权范围和验收条件。可选[常驻模板](./ai/README.md)或完整离线 Skill。
- **接入已有项目**。从上方版本页下载源码，按[接入指南](./docs/reading-and-adoption.md)选取[下游检查器配置](./downstream/README.md)。先合并到试用分支，保留项目现有的配置与锁文件。
- **打印**。按[本地导出说明](./docs/print.md)生成带目录和书签的中文 PDF。

## 首版完整能力总览（v1.0.0）

本仓库已围绕“唯一事实源 -> 确定性派生 -> 真实静态与浏览器门禁 -> 主流框架样板与分层渲染验证 -> 文档站与离线 Skill”建立完整可验证的链路：

1. **结构化唯一事实源（SSoT）**：全部 **20** 个章节、22 个受控领域、**138** 条正式规则与 185 条来源登记（外部 184 条，已核验 184 条，内部 LX 1 条）均维护在 `handbook/`，受 `schemas/*.schema.json`（Ajv 8.20.0）与 `scripts/lib/rule-validator.mjs` 严格校验。
2. **138 条正式生效规则**：覆盖 **74 条【强制】**、**56 条【推荐】**、**8 条【参考】**，贯穿通用编程、HTML/DOM、CSS 现代布局、JavaScript、TypeScript、组件数据流、React 19、Vue 3.5、Angular 22、Svelte 5、Next.js/Nuxt/SvelteKit SSR、API 契约与异步竞态、UI/无障碍、兼容与性能、安全编码、Node 工程环境、架构治理、自动化测试、AI 协同编码与可执行门禁。
3. **确定性派生产物与只读零漂移校验**：`npm run generate` 从 `handbook/` 一键生成 317 份确定性产物，包括根目录完整中文手册、`generated/`（规则字典、英文全文、英文速查、门禁映射、Explorer 索引与 138 份详情 JSON）、Skill 的 10 份章节切片、1 份字典、138 张单条规则卡与机器路由 JSON，以及 `site/guide/` 和 `site/en/rule-reference.md`；`npm run check:generated` 以只读模式检查零漂移、零缺失、零多余文件。
4. **真实静态检查器与正反例内存探针**：集成 ESLint 10.17、typescript-eslint 8.76（真实类型感知、`ignoreVoid: false`）、Stylelint 18.2、Prettier 3.10、`eslint-plugin-react-hooks` 7.1 与 `eslint-plugin-vue` 10.13，直接映射 **36 条正式规则（含 Angular/Svelte 子项目键，按 `ruleKey` 去重后共 54 个检查器键）**，在普通环境与 `CI=true` 环境下通过 **150 份静态夹具（75 份正例、75 份反例）** 与生产路径内存探针逐项实测。
5. **原生 TypeScript `Rule Explorer` 样板**：位于 [`examples/rule-explorer/`](./examples/rule-explorer/)，同源加载全部 138 条真实派生规则，支持 20 章下拉筛选、等级/中英文/紧凑编号检索、URL 查询恢复与历史前进后退、非法 URL 降级、复制编号与直达链接、Unicode 码点契约校验、单调令牌防竞态与 `320px`/`1280px` 键盘焦点恢复。
6. **四大主流框架样板与分层渲染验证**：采用独立锁文件隔离依赖（见 [框架兼容性矩阵](./docs/framework-compatibility.md)），提供 [`examples/react-next/`](./examples/react-next/README.md)（React 19.3 + Next.js 16.5）、[`examples/vue-nuxt/`](./examples/vue-nuxt/README.md)（Vue 3.5 + Nuxt 4.7）、[`examples/angular/`](./examples/angular/README.md)（Angular 22.3 + `angular-eslint` 22.8）与 [`examples/svelte-kit/`](./examples/svelte-kit/README.md)（Svelte 5.61 + SvelteKit 3.5）。React/Next 与 Vue/Nuxt 的静态检查由根仓 ESLint 覆盖，Angular 和 SvelteKit 另有各自 lint。并发 SSR 隔离仅适用于 Next、Nuxt 与 SvelteKit，Angular 只做构建后的 CSR 静态预览，四套样板都执行类型检查、单测、构建和 Chromium 验收。
7. **正式双语文档站与自定义站内搜索（`site/`）**：基于 VitePress 1.6.4 与自定义中英/规则 ID/工具键 MiniSearch 分词器，支持 `/modern-frontend-guidelines/` 子路径部署、稳定 `#fe-xxx-nnn` 锚点与 `320px` 移动端抽屉，已通过本地构建与 Chromium 实测（`npm run docs:build && npm run verify:docs`）。
8. **离线 Skill 与 AI 文本指引**。提供[独立 Skill](./skills/modern-frontend-guidelines/SKILL.md)和[下游模板](./ai/README.md)，支持 Codex、Antigravity、Claude Code、Cursor、Copilot 与 Junie。

---

## 核心文档与派生产物入口

| 文档 / 产物                                                                                                                                                 | 说明                                                                                                                              |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| [现代前端开发手册（凌霄版）.md](./%E7%8E%B0%E4%BB%A3%E5%89%8D%E7%AB%AF%E5%BC%80%E5%8F%91%E6%89%8B%E5%86%8C%EF%BC%88%E5%87%8C%E9%9C%84%E7%89%88%EF%BC%89.md) | 完整中文手册（由 `handbook/` 自动生成，含全部 20 章 138 条正式规则与 185 条来源登记（外部 184 条，已核验 184 条，内部 LX 1 条）） |
| [generated/handbook.en.md](./generated/handbook.en.md)                                                                                                      | 英文全文，含每条规则的正反例、例外和核验范围                                                                                      |
| [generated/rule-reference.en.md](./generated/rule-reference.en.md)                                                                                          | 英文规则速查索引（人工编写英文摘要生成，**非完整英文翻译**）                                                                      |
| [generated/gate-matrix.md](./generated/gate-matrix.md)                                                                                                      | 138 条正式规则的自动化检查器与人工评审覆盖边界映射表                                                                              |
| [generated/rules.json](./generated/rules.json)                                                                                                              | 机器可读全量规则字典 JSON                                                                                                         |
| [docs/rule-authoring-and-governance.md](./docs/rule-authoring-and-governance.md)                                                                            | 规范体系、规则编写、ID 生命周期、多维作用域与例外治理                                                                             |
| [docs/tooling-and-coverage.md](./docs/tooling-and-coverage.md)                                                                                              | 工具链基线、职责分离、实际检查覆盖边界与本地验证                                                                                  |
| [docs/framework-compatibility.md](./docs/framework-compatibility.md)                                                                                        | 根仓与五个隔离子项目的框架、工具链与浏览器实测兼容矩阵                                                                            |
| [docs/architecture-and-decisions.md](./docs/architecture-and-decisions.md)                                                                                  | 核心技术决策（ADR-01..07）与 Apache-2.0 许可及发布边界                                                                            |
| [docs/roadmap.md](./docs/roadmap.md)                                                                                                                        | 二十章首版完成明细与后续演进方向                                                                                                  |
| [docs/release-checklist.md](./docs/release-checklist.md)                                                                                                    | 发布前验证流程与授权范围                                                                                                          |
| [ai/README.md](./ai/README.md) · [ai/AGENTS.md](./ai/AGENTS.md)                                                                                             | 下游前端业务项目多 AI 工具规则模板（与维护本仓的根 [`AGENTS.md`](./AGENTS.md) 严格分离）                                          |
| [阅读路线、图示与渐进采用](./docs/reading-and-adoption.md)                                                                                                  | 按角色限时阅读、六个主题图示与存量项目渐进采用路径                                                                                |
| [场景指南与清单](./site/scenarios.md)                                                                                                                       | 从 12 类任务查找规则、失败恢复与验收步骤                                                                                          |
| [CHANGELOG.md](./CHANGELOG.md) · [CONTRIBUTING.md](./CONTRIBUTING.md)                                                                                       | 版本记录与贡献指南                                                                                                                |

---

## 维护本仓库的环境要求与本地运行

### 环境前提

- **Node.js**：`^24.15.0`（主验证基线为 **Node.js `24.24.0` LTS** + **npm `11.21.3`**；严格落在 Stylelint 18.2、Vitest 5.1 与 Nuxt 4.7 的共同支持交集内，不包含不受支持的 Node 25）。
- **浏览器测试前置**：首次运行浏览器 E2E 前，须在仓库根目录安装 Chromium（`npx playwright install chromium`）。

### 干净安装与验证命令

```bash
# 1. 顺序安装根仓及全部 5 个隔离子项目依赖，并准备 Playwright Chromium
# 从零依赖开始，安装入口仅依赖 Node 内置模块，无需先安装根包
npm run ci:all
npx playwright install chromium

# 2. 一键全量验收（核心门禁 + 双语文档站构建与实测 + 四大框架样板与分层渲染实测）
npm run verify:all

# 或分步执行：
npm run verify                   # 核心门禁（含规则、零漂移、Skill、夹具、仓库校验、格式、lint、类型、单测/文档正例实测、Explorer 构建与 E2E、只读发布预检）
npm run docs:build               # 构建双语 VitePress 文档站
npm run verify:docs              # Chromium 实测文档站路由、渲染表格、站内搜索、英文锚点与 320px 抽屉
npm run verify:examples          # 依次实测 React/Next、Vue/Nuxt、Angular、Svelte/SvelteKit 样板
```

单项命令清单（与 `package.json` 保持完全一致）：

```bash
npm run ci:all                   # 顺序在根仓与 5 个隔离子项目执行 npm ci（零 --force / --legacy-peer-deps）
npm run generate                 # 从 handbook/ 确定性生成全部正式派生产物（317 份）
npm run check:generated          # 只读检查全部派生产物零漂移、无缺失、无多余文件
npm run verify:rules             # 校验 handbook/ 规则、Schema、来源、关联与文件引用
npm run verify:skills            # 校验独立离线 Agent Skill（含外部临时目录断链检验）
npm run verify:fixtures          # ESLint / typescript-eslint / Stylelint / React / Vue 正反例与生产探针校验
npm run verify:repo              # 校验编码/LF、Git 可见交付集、版本、许可、6 套锁文件对账、统计对账与链接锚点
npm run verify:release-readiness # 本地只读发布准备检查（不修改仓库、不触发发布）
npm run verify:sources:online -- --json=target/source-online-verification.json # 逐条联网检查非 LX 来源，带重试，不属于离线门禁
npm run format:check             # Prettier 只读格式检查
npm run lint                     # ESLint + Stylelint 检查源码、脚本、测试与合规夹具
npm run typecheck                # TypeScript strict 检查（app / node / fixtures）
npm run test:unit                # Vitest 单元测试（含手册正例实测、Markdown 表格、CLI 门禁与异步故障注入）
npm run build                    # 构建 Rule Explorer 至 dist/rule-explorer
npm run test:e2e                 # Chromium 实测 Rule Explorer 和正文示例（表单、批量选择、选项卡、下载等）
npm run dev                      # 本地启动 Rule Explorer 开发服务器（http://127.0.0.1:5173）
npm run docs:build               # 构建 VitePress 双语文档站至 site/.vitepress/dist
npm run docs:pdf                 # 本地导出带书签的中文手册到 target/pdf/
npm run docs:preview             # 本地预览已构建的 VitePress 文档站（http://127.0.0.1:4174）
npm run verify:docs              # Chromium 实测文档站路由、DOM 表格逐行对账、全量 ID/SSOT/英文搜索与 320px 抽屉
npm run verify:examples          # 依次验证 React/Next、Vue/Nuxt、Angular、Svelte/SvelteKit 样板（支持 --only=<target>）
npm run verify:all               # 串行执行 verify -> docs:build -> verify:docs -> verify:examples 全量总门禁
```

---

## 覆盖边界与诚实披露（`FE-AGT-001`）

1. **静态映射与工具基础规则区分**：根仓与子项目静态配置直接映射 **36 条正式手册规则（70 条检查器登记按 `ruleKey` 去重后共 54 个规则键）**，逐条清单与漏检面见 [`generated/gate-matrix.md`](./generated/gate-matrix.md)；Angular（`angular-eslint`）与 Svelte（`eslint-plugin-svelte`）在各自样板工程中独立运行、键已登记进手册并由 `verify:fixtures` 用子项目自身配置真跑夹具；warn 级切片（`FE-GEN-001`、`FE-REACT-003`、`FE-SEC-008`、下标 key、`no-unsafe-*`、`FE-CSS-008`）不拦 CI、靠评审确认；其余工具推荐规则仅作基础卫生检查，不计入正式手册 138 条规则数。
2. **浏览器与无障碍实测范围**：构建目标参考 Chrome 111 / Edge 111 / Firefox 114 / Safari 16.4，但当前自动化 E2E **仅在 Playwright Chromium（1280px 与 320px CSS 视口）上实测**，尚未在真实 Firefox / Safari、真实移动设备或真实读屏器（NVDA / VoiceOver / JAWS）上测试。
3. **远端与发布**。请按发布标签对应的提交核对 [GitHub Actions 验证记录](https://github.com/zhanglx-kiko/modern-frontend-guidelines/actions/workflows/verify.yml)。手册通过 GitHub Release 分发，仓库及样板均保留 `private: true`。

---

## 参与贡献与维护

维护本仓库请先阅读 [`AGENTS.md`](./AGENTS.md) 与 [`CONTRIBUTING.md`](./CONTRIBUTING.md)。
