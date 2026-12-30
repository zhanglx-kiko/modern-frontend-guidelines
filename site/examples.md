---
title: 框架样板与渲染验证工程
description: 原生 TypeScript Rule Explorer 与 React/Next.js、Vue/Nuxt、Angular、Svelte/SvelteKit 四大可运行样板工程说明，并标明 SSR 与 CSR 静态预览的验证边界。
---

# 框架样板与渲染验证工程

先用原生 TypeScript 的 Rule Explorer 体验目录浏览、筛选和详情查看。四个框架样板共用同一份规则数据，还提供本地清单，方便比较不同框架如何管理状态、处理请求和恢复错误。

## 从筛选到恢复

从[列表场景](./scenarios#search)进入原生 Rule Explorer。已有根依赖时在仓库根目录执行 `npm run dev`，打开终端显示的本地地址。输入 `fehtml001`，核对唯一结果，再改为无匹配的 `不可能存在的规则词XYZ`。用 Tab 到“清空筛选并恢复列表”，按 Enter 后列表恢复，焦点回到搜索框。

搜索在本地执行。验证[请求乱序](./guide/ch12#fe-async-001)要换到详情加载，在 `tests/e2e/rule-explorer.async.spec.ts` 查看受控的响应次序。对照[审核清单](./scenarios#review)分别记录实际界面行为与尚未验证的服务端分页、权限和写入。

## 样板清单与依赖隔离策略

Rule Explorer 使用根仓依赖。四个框架样板和文档站各自维护 `package.json` 与 `package-lock.json`，隔离 Vite 6、Vite 8 和各框架 CLI 的依赖要求。禁止用 `--force` 或 `--legacy-peer-deps` 绕过版本冲突。

在根目录执行 `npm run ci:all` 顺序安装全部六套依赖。`npm run verify:examples` 只验证四个框架样板，其中 Next、Nuxt、SvelteKit 验证 SSR 并发隔离，Angular 验证构建后的 CSR 静态预览。文档站需依次执行 `npm run docs:build` 和 `npm run verify:docs`。要一并验证核心功能、文档站和样板，执行 `npm run verify:all`。

| 样板目录                  | 技术栈与锁定版本                                           | 默认本地地址 / 启动命令                                                               | 重点验证的手册规则                                                                              | 真实能力与边界说明                                                                                                                         |
| ------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `examples/rule-explorer/` | 原生 TypeScript `6.0.3` + Vite `8.4.3`                     | 根目录 `npm run dev`（`http://127.0.0.1:5173`）                                       | `FE-HTML-001`、`FE-CSS-001..002`、`FE-API-001`、`FE-ASYNC-001`、`FE-UX-001`、`FE-A11Y-001..002` | 138 条真实规则加载、20 章筛选、URL 状态/历史回退、Unicode 码点契约校验、异步竞态与故障注入、320/1280 键盘焦点恢复                          |
| `examples/react-next/`    | React `19.3.1` + Next.js `16.5.2` App Router               | `cd examples/react-next && npm run build && npm run start`（`http://127.0.0.1:3101`） | `FE-REACT-001..003`、`FE-SSR-001`、`FE-SSR-002`、`FE-API-001..002`、`FE-UX-002`                 | Server Component 请求隔离 + 叶子客户端组件；浏览器 `localStorage` 本地收藏持久化 + 无状态服务端目录校验接口（防双击重入、变更即时失效）    |
| `examples/vue-nuxt/`      | Vue `3.5.47` + Nuxt `4.7.1`                                | `cd examples/vue-nuxt && npm run build && npm run start`（`http://127.0.0.1:3102`）   | `FE-VUE-001..002`、`FE-SSR-001`、`FE-SSR-003`                                                   | 纯 `computed`、`onWatcherCleanup`、`useState` + `useFetch` SSR payload 复用（仅请求头场景零水合警告、零客户端重复请求）、本页内存收藏      |
| `examples/angular/`       | Angular `22.3.3` + `angular-eslint 22.8.0` + TS `6.0.3`    | `cd examples/angular && npm run build && npm run start`（`http://127.0.0.1:3103`）    | `FE-ANG-001..002`、`FE-CMP-001`、`FE-API-001..002`、`FE-A11Y-001`                               | Standalone 组件、Signals + 纯 `computed()`、`DestroyRef`/`takeUntilDestroyed`、超时与 500 重试恢复、空态焦点恢复（CSR 样板、本页内存收藏） |
| `examples/svelte-kit/`    | Svelte `5.61.1` + SvelteKit `3.5.2` + `adapter-node 6.0.7` | `cd examples/svelte-kit && npm run build && npm run start`（`http://127.0.0.1:3104`） | `FE-SVELTE-001..002`、`FE-SSR-001`、`FE-SSR-004`、`FE-API-001..002`                             | `$state` / 纯 `$derived` / `$effect` 清理、服务端 `load` 请求隔离、浏览器 `localStorage` 持久化 + 原生 POST 和增强校验、取消与防重入       |

## 统一安装、验收与停止方式

```bash
# 1. 从仓库根目录顺序安装全部 6 套隔离依赖
npm run ci:all

# 2. 首次运行或 Playwright 版本变化后安装匹配的 Chromium
npx playwright install chromium

# 3. 依次验收全部四大框架样板（构建、类型/检查、真实服务或静态预览与 Playwright Chromium 行为断言）
npm run verify:examples

# 4. 也可单独验证指定框架样板（如 --only=vue-nuxt / --only=svelte-kit）
node ./scripts/verify-examples.mjs --only=vue-nuxt
```

- 启动任一本地样板服务后，在对应终端按 `Ctrl+C` 即可停止；`vue-nuxt`、`angular`、`svelte-kit` 均提供跨平台 `scripts/start.mjs` 或 `scripts/preview.mjs`，在 Windows PowerShell 与 Linux/macOS bash 中均可直接 `npm run start`。
- 四个框架子目录均附带独立的 `README.md`，详述版本、命令、URL/端口、对应手册条款及教学边界（如演示视角请求头不构成生产鉴权、无后端数据库持久化）。
