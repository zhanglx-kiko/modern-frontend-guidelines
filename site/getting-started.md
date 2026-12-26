---
title: 快速接入指南
description: 在前端业务项目中接入现代前端开发手册（凌霄版）的静态门禁、AI 指引与离线 Agent Skill。
---

# 快速接入指南

《现代前端开发手册（凌霄版）》支持按团队当前阶段渐进接入，不要求业务项目强行迁移到手册仓库自身的 Node 或构建工具版本。

阅读和采用文本指引无需安装工具。先在[场景指南](./scenarios#search)找一个任务，点规则编号看范围、正反例和例外，再用[开发清单](./scenarios#development)或[审核清单](./scenarios#review)记录结果。站内可输入 `FE-ASYNC-001` 或 `feasync001`。离线可搜索根目录中文手册中的完整编号。

维护者需要打印时，在完成下方环境准备后运行 `npm run docs:pdf`，在 `target/pdf/` 打开 PDF。书签、链接和分页复查见仓库 `docs/print.md`。

## 1. 按角色选择接入路径

- **一线前端开发者**：先通读 [手册总览与二十章导航](./guide/overview)，重点查阅与当前技术栈匹配的章节（如 [Ch05 TypeScript](./guide/ch05)、[Ch07 React](./guide/ch07)、[Ch08 Vue](./guide/ch08)、[Ch09 Angular](./guide/ch09)、[Ch10 Svelte](./guide/ch10)、[Ch11 SSR](./guide/ch11)）。
- **技术负责人与质量治理团队**：查看 [可执行门禁映射与来源登记](./guide/appendix-gates)，将 ESLint 10 / typescript-eslint / Stylelint 18 / Prettier 3 配置与正反例验证思路引入项目 CI。
- **AI Coding Agent 用户**：复制 `ai/` 下对应宿主的规则模板（如 `AGENTS.md`、`CLAUDE.md`、`.cursor/rules/lingxiao-frontend.mdc`），或直接加载独立离线 Skill 目录 `skills/modern-frontend-guidelines/`，详见 [AI 与 Skill 指南](./ai-and-skills)。

## 2. 本地运行手册仓库完整验证

本仓库要求 Node.js `^24.15.0`（主验证基线 `24.24.0 LTS` + `npm 11.21.3`）：

```bash
# 1. 顺序安装根仓及全部 5 个隔离子项目依赖，并准备 Playwright Chromium
# 从零依赖开始，安装入口仅依赖 Node 内置模块，无需先安装根包
npm run ci:all
npx playwright install chromium

# 2. 一键执行全量总门禁（核心门禁 + 双语文档站 + 四大框架样板与 SSR/CSR 分层验证）
npm run verify:all

# 或分步执行：
npm run verify
npm run docs:build && npm run verify:docs
npm run verify:examples
```

## 3. 接入原则

1. **先盘点既有环境**：沿用目标仓库的包管理器、锁文件、TypeScript 版本与组件体系，不擅自用 `--force` 或 `--legacy-peer-deps` 绕过依赖冲突（见 [`FE-ENG-001`](./guide/ch16#fe-eng-001) 与 [`FE-AGT-002`](./guide/ch19#fe-agt-002)）。
2. **明确工具与测试边界**：静态规则仅拦截可静态判定的子集；接口运行时契约、竞态取消、键盘焦点恢复与 SSR 请求隔离仍须配套单元测试与真实浏览器验证（见 [`FE-GATE-001`](./guide/ch20#fe-gate-001)）。
3. **如实披露验证结果**：每次交付按构建、静态检查、单元与浏览器实测分别报告，不以构建通过或静态截图替代交互断言（见 [`FE-AGT-001`](./guide/ch19#fe-agt-001)）。
