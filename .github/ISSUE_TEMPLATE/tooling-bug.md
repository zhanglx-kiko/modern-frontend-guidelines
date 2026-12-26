---
name: 工具链、夹具、文档站或样板缺陷（Tooling / Example Bug）
about: 报告 ESLint/Stylelint/TypeScript 配置、正反例门禁、Rule Explorer、文档站、Agent Skill 或框架样板问题
title: '[Tooling] 简述缺陷现象'
labels: ['bug', 'tooling']
---

## 1. 受影响模块

- [ ] 规则校验 / 派生产物生成（`scripts/generate.mjs`）
- [ ] 静态检查与正反例门禁（`eslint.config.mjs` / `stylelint.config.mjs` / `fixtures/lint/`）
- [ ] 原生 TypeScript Rule Explorer（`examples/rule-explorer/`）
- [ ] 框架样板与 SSR/CSR 渲染边界（`react-next` / `vue-nuxt` / `angular` / `svelte-kit`）
- [ ] VitePress 双语文档站与搜索（`site/`）
- [ ] 独立 Agent Skill 或多 AI 模板（`skills/` / `ai/`）
- [ ] 场景指南、AI 指引或本地打印

## 2. 复现环境

- 操作系统：
- Node.js 版本（要求 `^24.15.0`）：
- npm 版本：
- 是否设置 `CI=true`：

## 3. 复现步骤与实际输出

（附上执行命令、退出码与完整脱敏错误日志。）

## 4. 预期行为

（说明依据哪条手册规则或验证契约应当出现何种结果。）
