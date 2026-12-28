# 架构设计决策与技术基线说明

本文记录《现代前端开发手册（凌霄版）》（`v1.0.0` 首版）的关键工程决策（ADR-01..07）、Apache-2.0 许可边界以及框架与工具生态核验记录。

---

## 1. 核心架构决策记录

### ADR-01：采用“单条规则 Markdown + 结构化 Frontmatter + JSON 注册表”作为唯一事实源

- **背景**：前端生态跨越 HTML、CSS、JS、TS、4 个主流组件框架、3 个元框架与浏览器/Node 双宿主，规则作用域维度远高于单一后端语言生态。
- **决策**：采用 `handbook/rules/<domain>/FE-XXX-NNN.md` 搭配 `handbook/chapters.json`、`handbook/sources.json` 与 `schemas/*.schema.json` 作为唯一权威源，英文译文按同一领域和编号维护在 `handbook/rules-en/`，由 `scripts/generate.mjs` 汇编为 [英文全文](../generated/handbook.en.md)。同一命令还生成根目录完整中文手册、`generated/`、`skills/modern-frontend-guidelines/references/`、`skills/modern-frontend-guidelines/rules/`、`site/guide/` 与 `site/en/rule-reference.md`。
- **收益**：单条规则独立演化、便于 PR 评审与 Ajv Schema 校验；所有人类阅读物、机器字典、文档站页面与离线 Skill 切片共享同一权威源，通过只读 `npm run check:generated` 彻底消除漂移。

### ADR-02：首版锁定 TypeScript 6.0.3，不强行升级至 TypeScript 7.x

- **实测依据（2026-12-15/16 核验）**：
  - `typescript-eslint@8.76.0` 官方 `peerDependencies` 声明 `typescript: ">=4.8.4 <6.1.0"`；
  - `@angular/build@22.3.1` 与 Angular 22 官方版本兼容表要求 `typescript: ">=6.0 <6.1"`；
  - `@sveltejs/kit@3.5.2` 官方 `peerDependencies` 声明 `typescript: "^6.0.0 || ^7.1.0"`。
- **决策**：全仓与四大框架样板统一锁定 `typescript@6.0.3`，绝不使用 `--force` 或 `--legacy-peer-deps` 强行跨越版本冲突。

### ADR-03：原生 TypeScript `Rule Explorer` 作为核心参考样板

- **背景**：核心规范体系需要一个零框架依赖、可直接验证 JSON Schema 契约、Unicode 码点校验、过期异步令牌、URL 历史回退、320px 响应式重排与键盘焦点恢复的参考实现。
- **决策**：采用原生 TypeScript + HTML + CSS + Vite 8（`examples/rule-explorer/`），通过 `publicDir: generated/explorer` 直接托管真实派生索引与 138 份详情 JSON。

### ADR-04（P1 历史决策）与 ADR-05（P2–P4 演进）：根仓与多框架/文档站采用显式独立锁文件隔离

- **P1 历史背景（ADR-04）**：P1 阶段无框架样板与文档站，保持单根 `package.json` + 单根 `package-lock.json` 最简洁。
- **P2–P4 实测冲突依据（2026-12-16 核验）**：
  - VitePress `1.6.4` 依赖 `vite@^5.4.14`，与根仓及 SvelteKit 3.5 所使用的 `vite@8.4.3` 存在主版本冲突；
  - Next.js `16.5.2`、Nuxt `4.7.1`、Angular CLI `22.3.1`（`angular-eslint@22.8.0`）与 SvelteKit `3.5.2`（`eslint-plugin-svelte@3.24.1`）各自携带不同的构建插件、类型生成与编译器依赖。
- **决策（ADR-05）**：根目录继续保留轻量、快速的单根工具链（含 ESLint 10 + `eslint-plugin-react-hooks` + `eslint-plugin-vue` 供全仓正反例门禁使用），而 `site/`、`examples/react-next/`、`examples/vue-nuxt/`、`examples/angular/`、`examples/svelte-kit/` 五个子项目各自维护独立 `package.json` 与精确 `package-lock.json`。各 `package.json` 标为 `private: true`、`license: "Apache-2.0"`，对应 lockfile 使用 lockfileVersion 3 并保持包名、版本和许可证元数据一致，通过根目录 `npm run ci:all`、`npm run verify:all`、`npm run docs:build`、`npm run verify:docs`、`npm run verify:examples` 统一编排安装与验证，零 `--force` / `--legacy-peer-deps`。

### ADR-06：文档站采用 VitePress 1.6 + 构建/客户端共享 MiniSearch 分词器

- **背景**：VitePress 默认本地搜索对中文双字检索、去连字符规则编号（如 `fereact002`）以及含斜杠/连字符的工具规则键（如 `no-unsafe-finally`、`react-hooks/rules-of-hooks`）召回率不足，且构建期 `JSON.stringify(siteData)` 会剥离函数型 `tokenize` 配置。
- **决策**：编写独立的 `site/.vitepress/search-tokenizer.mjs`，在 `site/.vitepress/config.mts`（构建期建索引）与 `site/.vitepress/theme/index.ts`（客户端 `enhanceApp` 解包挂载）共享同一配置，并为每条正式规则生成固定 `{#fe-xxx-nnn}` 锚点，默认配置 `/modern-frontend-guidelines/` 子路径并通过 Chromium 实测双语完整和紧凑 ID、业务词与工具键查询与 `320px` 移动端导航。

### ADR-07：Agent Skill 与多 AI 工具模板采用“精简模板与离线规则卡”双层架构

- **决策**：
  - `ai/` 提供精炼的下游业务项目常驻模板（`AGENTS.md` / `AGENTS.en.md` / `CLAUDE.md` / Cursor `.mdc` / Copilot / Junie）和选用说明。双语九类任务提示词集中在 `skills/modern-frontend-guidelines/workflows.md`，供站点与离线用户共用；
  - `skills/modern-frontend-guidelines/` 遵循 [Agent Skills 开放规范](https://agentskills.io/specification)，由 `npm run generate` 自动生成 10 份章节切片、1 份字典、138 张单条规则卡与机器路由 JSON；卡片提取执行摘要、适用条件及核验要点，按目标项目核对。字典与 JSON 共用代码信号，只读命中行或运行包内 `scripts/lookup.mjs`，需要完整条件时按卡片锚点提取单条原文，并由 `npm run verify:skills` 在仓库外临时目录检验 100% 离线自包含与 1:1 规则覆盖。

---

## 2. 开源许可证与发布边界

- **已确认许可证**：项目所有者已明确决定本项目采用 **Apache License 2.0**，与同系列 `modern-java-guidelines` 保持一致。
- **当前落地状态**：
  - 仓库根目录已创建标准 [`LICENSE`](../LICENSE)，正文与 Apache 官方标准文本（`https://www.apache.org/licenses/LICENSE-2.0.txt`）及 Java 参考仓 `LICENSE` 逐段核对一致，保留标准附录中的通用占位文字（`Copyright [yyyy] [name of copyright owner]`），未自行虚构版权主体、年份或无关法律声明。
  - 根目录及全部五个隔离子项目的 `package.json` 均统一声明 `"license": "Apache-2.0"` 与 `"private": true`；对应 `package-lock.json` 使用 lockfileVersion 3，并保持包名、版本和许可证元数据一致。`npm run verify:repo` 与 `npm run verify:release-readiness` 持续核验这些关系。
  - 当前仓库全部规则说明与示例均为原创表达，无需要独立转述的第三方版权通知，因此不创建无实际内容的空 `NOTICE` 文件。
- **发布边界**。手册通过 [GitHub Release](https://github.com/zhanglx-kiko/modern-frontend-guidelines/releases/tag/v1.0.0) 分发。每次发版须获项目所有者授权，版本、标签和源码提交须对应。开源许可不授予操作仓库的权限。发布 npm 包、启用 GitHub Pages 或改变仓库设置均需另行授权。

---

## 3. 框架、工具与生态一手核验记录（2026-12-15 / 2026-12-16）

| 生态对象                | 官方入口                                                                                         | 核验日期与实测落盘版本                                                                                                                                                                                                                                        | 对应章节 / 位置                      |
| :---------------------- | :----------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------- |
| React / Next.js         | `https://react.dev/reference/rules` · `https://nextjs.org/docs/app`                              | 2026-12-15/16 核验；实测 `react@19.3.1`、`next@16.5.2`、`eslint-plugin-react-hooks@7.1.1`                                                                                                                                                                     | Ch07 / Ch11 · `examples/react-next/` |
| Vue / Nuxt              | `https://vuejs.org/style-guide/` · `https://nuxt.com/docs/4.x/getting-started/data-fetching`     | 2026-12-15/16 核验；实测 `vue@3.5.47`、`nuxt@4.7.1`、`eslint-plugin-vue@10.13.0`                                                                                                                                                                              | Ch08 / Ch11 · `examples/vue-nuxt/`   |
| Angular                 | `https://angular.dev/style-guide` · `https://angular.dev/reference/versions`                     | 2026-12-15/16 核验；实测 `@angular/core@22.3.3`、`@angular/cli@22.3.1`、`angular-eslint@22.8.0`                                                                                                                                                               | Ch09 · `examples/angular/`           |
| Svelte / SvelteKit      | `https://svelte.dev/docs/svelte/best-practices` · `https://svelte.dev/docs/kit/state-management` | 2026-12-15/16 核验；实测 `svelte@5.61.1`、`@sveltejs/kit@3.5.2`、`@sveltejs/adapter-node@6.0.7`、`svelte-check@4.8.1`、`eslint-plugin-svelte@3.24.1`（注：实测确认 SvelteKit 3.5 已改用 `vite.config.ts` 传入 `sveltekit({ adapter })` 且移除旧 `$lib` 别名） | Ch10 / Ch11 · `examples/svelte-kit/` |
| VitePress               | `https://vitepress.dev/`                                                                         | 2026-12-16 核验；实测 `vitepress@1.6.4`（隔离在 `site/`）                                                                                                                                                                                                     | `site/`                              |
| Agent Skills 规范       | `https://agentskills.io/specification`                                                           | 2026-12-16 HTTP 200 完整核验 `SKILL.md` Frontmatter 规范                                                                                                                                                                                                      | `skills/modern-frontend-guidelines/` |
| Web Baseline & 业界指南 | `https://web.dev/baseline` · Google / Airbnb / Alibaba `f2e-spec`                                | 仅作工程风格参考或基线依据，不冒充语言标准，不整套引入旧配置                                                                                                                                                                                                  | Ch14 及相关条款                      |
