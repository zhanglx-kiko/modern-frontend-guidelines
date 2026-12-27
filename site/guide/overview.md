---
title: 手册总览与凡例
description: 现代前端开发手册（凌霄版）20 章 138 条正式规则总览、三级约束、多维作用域与冲突裁决原则。
---

<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 手册总览与二十章导航

按[场景与验收清单](../scenarios)选择任务，或使用 [AI 任务提示词](../ai-and-skills)。检索支持完整编号 `FE-ASYNC-001` 和紧凑写法 `feasync001`。

《现代前端开发手册（凌霄版）》（Modern Frontend Guidelines `v1.0.0`，尚未正式发布）以 `handbook/` 为唯一规则事实源，当前共收录 **138** 条生效规则（**【强制】74 条**、**【推荐】56 条**、**【参考】8 条**），覆盖全部 **20** 个正式章节与 **185** 条来源登记（含 **184** 条外部资料登记与 **1** 条凌霄版自主工程决策 `LX`）。

## 三级约束与冲突裁决

- **【强制】**：在适用作用域内必须遵守；确有规范内例外前提时，须补充测试与评审留痕。
- **【推荐】**：新增代码默认采用，合理偏离须说明架构或业务权衡。
- **【参考】**：按团队阶段与项目规模可选采纳，不得直接设为默认硬阻断。
- **约束等级与静态工具能力解耦**：缺少静态 linter 覆盖的【强制】条款仍由运行时测试、浏览器实测与人工评审共同守卫。
- **作用域裁决**：跨维度取交集、同维度取并集；未知目标环境不得假定最高语言或浏览器版本；框架契约不得突破安全与无障碍红线。

## 二十章正文导航

| 章节 | 中文标题 | 英文标题 | 正式规则数 | 入口 |
| :--- | :--- | :--- | :--- | :--- |
| 第 01 章 | 通用编程规约 | General Programming Conventions | 5 | [阅读本章](./ch01) |
| 第 02 章 | HTML、语义化与 DOM | HTML, Semantics, and DOM | 6 | [阅读本章](./ch02) |
| 第 03 章 | CSS、现代布局、响应式设计与样式工程 | CSS, Modern Layout, Responsive Design, and Styling Engineering | 8 | [阅读本章](./ch03) |
| 第 04 章 | JavaScript 现代语法与运行机制 | Modern JavaScript Syntax and Runtime Mechanics | 9 | [阅读本章](./ch04) |
| 第 05 章 | TypeScript 类型系统与工程实践 | TypeScript Type System and Engineering Practices | 5 | [阅读本章](./ch05) |
| 第 06 章 | 组件设计、状态管理与数据流 | Component Design, State Management, and Data Flow | 7 | [阅读本章](./ch06) |
| 第 07 章 | React 专项 | React Specific Guidelines | 7 | [阅读本章](./ch07) |
| 第 08 章 | Vue 专项 | Vue Specific Guidelines | 5 | [阅读本章](./ch08) |
| 第 09 章 | Angular 专项 | Angular Specific Guidelines | 6 | [阅读本章](./ch09) |
| 第 10 章 | Svelte 专项 | Svelte Specific Guidelines | 5 | [阅读本章](./ch10) |
| 第 11 章 | Next.js、Nuxt、SvelteKit 与服务端渲染 | Next.js, Nuxt, SvelteKit, and Server-Side Rendering | 8 | [阅读本章](./ch11) |
| 第 12 章 | 网络请求、API 契约、异常处理与前后端协同 | Networking, API Contracts, Error Handling, and Backend Integration | 10 | [阅读本章](./ch12) |
| 第 13 章 | UI 设计、交互体验、表单、可访问性与动效 | UI Design, Interaction UX, Forms, Accessibility, and Motion | 18 | [阅读本章](./ch13) |
| 第 14 章 | 浏览器兼容性、性能优化、资源与内存管理 | Browser Compatibility, Performance, Resources, and Memory | 6 | [阅读本章](./ch14) |
| 第 15 章 | 前端安全编码 | Frontend Secure Coding | 9 | [阅读本章](./ch15) |
| 第 16 章 | Node.js 前端工程环境、包管理、构建与依赖治理 | Node.js Frontend Environment, Package Management, Build, and Dependencies | 4 | [阅读本章](./ch16) |
| 第 17 章 | 工程架构、模块边界与大型项目治理 | Architecture, Module Boundaries, and Large-Scale Governance | 4 | [阅读本章](./ch17) |
| 第 18 章 | 单元测试、组件测试与端到端测试 | Unit, Component, and End-to-End Testing | 6 | [阅读本章](./ch18) |
| 第 19 章 | AI 智能体协同编码专项 | AI Coding Agent Collaboration | 7 | [阅读本章](./ch19) |
| 第 20 章 | 可执行规则字典与自动化质量门禁 | Executable Rule Dictionary and Automated Quality Gates | 3 | [阅读本章](./ch20) |

另可查阅 [可执行门禁映射与来源登记表](./appendix-gates) 以及 [English Quick Reference](../en/rule-reference)。
