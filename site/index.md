---
layout: home
title: 现代前端开发手册（凌霄版）
hero:
  name: 现代前端开发手册
  text: 凌霄版 · Modern Frontend Guidelines
  tagline: 从一次搜索、提交或重试出发，查规则、看正反例，按清单验证用户能否完成任务。
  actions:
    - theme: brand
      text: 阅读二十章手册
      link: /guide/overview
    - theme: alt
      text: 5 分钟快速接入
      link: /getting-started
    - theme: alt
      text: English Quick Reference
      link: /en/rule-reference
    - theme: alt
      text: 场景与验收清单
      link: /scenarios
    - theme: alt
      text: AI 任务提示词
      link: /ai-and-skills

features:
  - title: 唯一事实源与确定性派生
    details: 全部 138 条正式规则与 187 条来源登记（外部 186 条，已核验 186 条，内部 LX 1 条）统一维护在 handbook/，自动生成完整手册、门禁字典、Explorer 数据、离线 Skill 切片与本站全部二十章页面，零漂移门禁守卫。
  - title: 真实静态门禁与正反例探针
    details: 覆盖 ESLint 10、typescript-eslint 8.76、Stylelint 18、React Hooks 与 Vue SFC 规则，拒绝假通过——用配对正反例夹具与生产配置内存探针验证普通与 CI 环境一致生效。
  - title: 原生 TS 与四大框架样板
    details: 提供原生 TypeScript Rule Explorer 及 React 19 + Next.js 16、Vue 3.5 + Nuxt 4.7、Angular 22、Svelte 5 + SvelteKit 3.5 真实可运行样板与 Playwright Chromium 验证。其中 Next、Nuxt、SvelteKit 验证 SSR 并发隔离，Angular 验证构建后的 CSR 静态预览。
  - title: 多 AI 工具模板与离线 Agent Skill
    details: 内置面向 Codex、Antigravity、Claude Code、Cursor、Copilot 与 Junie 的精炼规则模板，以及按领域切分、可脱离仓库独立运行的标准 Agent Skill。
---

## 为什么选择《现代前端开发手册（凌霄版）》？

- **严格区分规范与个人风格**：每条规则均标注 `【强制】`、`【推荐】` 或 `【参考】` 三级约束与多维作用域（宿主、阶段、语言、框架、浏览器），并如实记录标准、工具文档与凌霄版自主工程决策边界。
- **诚实的自动化边界**：拒绝把“装了 linter”宣传为“100% 自动覆盖”。无法仅靠静态分析证明的契约校验、异步竞态、SSR 请求隔离、键盘焦点恢复与无障碍交互，全部配套单元与真实浏览器测试或人工评审要点。
- [当前版本 `v1.0.1`](https://github.com/zhanglx-kiko/modern-frontend-guidelines/releases/tag/v1.0.1) 采用 **Apache License 2.0** 协议开源。
