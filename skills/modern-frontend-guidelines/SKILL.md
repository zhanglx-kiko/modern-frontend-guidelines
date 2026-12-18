---
name: modern-frontend-guidelines
description: 'Apply Modern Frontend Guidelines (Lingxiao Edition v0.1.0) when authoring, refactoring, debugging, or reviewing frontend web code across TypeScript, JavaScript, HTML, CSS, React/Next.js, Vue/Nuxt, Angular, Svelte/SvelteKit, API contracts, accessibility, security, testing, and CI quality gates. Enforces Step-0 stack detection, offline domain-sliced references, AI anti-pattern checks, and honest multi-layer verification.'
license: Apache-2.0
metadata:
  version: '0.1.0'
  handbook: '现代前端开发手册（凌霄版）'
  ruleCount: '50'
  chapterCount: '20'
---

# Modern Frontend Guidelines (Lingxiao Edition · `v0.1.0`)

本 Skill 是《现代前端开发手册（凌霄版）》面向 AI Coding Agent 的**完全离线、自包含**执行技能包（覆盖全部 20 章、50 条正式规则）。本目录内的全部引用均指向内部 `references/*.md`，可在脱离主仓库的独立目录中直接使用。

---

## Step-0：开工前必做环境识别（`FE-AGT-002`）

编写、修改或评审任何前端代码前，先读取目标项目真实配置，**严禁猜测版本或照搬手册仓自身环境**：

1. **运行环境与包管理**：检查目标项目 `package.json`、`engines`、`.nvmrc` 及实际锁文件（`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` / `bun.lock`），沿用既有包管理器与版本基线；禁止擅自引入重复库或用 `--force` / `--legacy-peer-deps` 掩盖依赖冲突（`FE-ENG-001`、`FE-ENG-002`）。
2. **技术栈与渲染模式**：确认当前项目是原生 TypeScript、React / Next.js、Vue / Nuxt、Angular 还是 Svelte / SvelteKit，识别真实版本与渲染边界（CSR / SSR / SSG / Hydration），未知版本时采用保守兼容写法。
3. **既有资产与约束**：先查找项目既有的基础组件、样式变量（design tokens）、请求客户端、表单与测试工具，优先复用并遵守既有目录边界（`FE-CSS-003`、`FE-ARCH-001`、`FE-ARCH-002`）。

---

## 约束等级与冲突裁决

- **`【强制】`**：必须遵守的工程红线；确有规范内例外条件时，须同时满足例外前提并留存测试/评审证据。
- **`【推荐】`**：默认应采用的工程最佳实践；偏离时须有明确业务或架构权衡说明。
- **`【参考】`**：视项目规模与团队阶段可选采纳的扩展实践。
- **冲突裁决顺序**：`宿主平台与安全边界 > 目标项目既有明确约束与业务契约 > 本手册正式条款（精确框架/宿主版本作用域优先于通用条款） > 工具默认风格`。

---

## 按需加载领域切片索引（渐进式披露）

仅读取与当前任务直接相关的切片，不要一次性把全部 11 份参考塞进上下文：

| 切片文件                                                                                 | 覆盖章节与领域                                           | 典型触发场景                                                                                    |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| [`references/01-foundations-html-css.md`](references/01-foundations-html-css.md)         | 01 通用 (`GEN`)、02 HTML (`HTML`)、03 CSS (`CSS`)        | 空值判断、表单按钮与语义控件、重复属性/简写覆盖、`320px` 响应式重排、设计变量                   |
| [`references/02-javascript-typescript.md`](references/02-javascript-typescript.md)       | 04 JS (`JS`)、05 TS (`TS`)                               | `finally` 控制流、严格相等、Promise 并发与拒绝、悬空 Promise、`unknown` 与可辨识联合            |
| [`references/03-components-react.md`](references/03-components-react.md)                 | 06 组件 (`CMP`)、07 React (`REACT`)                      | 单一权威状态与派生、组件契约、React 渲染纯度、Hooks 规则、Effect 边界与清理                     |
| [`references/04-vue-angular-svelte.md`](references/04-vue-angular-svelte.md)             | 08 Vue (`VUE`)、09 Angular (`ANG`)、10 Svelte (`SVELTE`) | Vue `computed`/props/`onWatcherCleanup`、Angular Signals/`DestroyRef`、Svelte 5 Runes/`$effect` |
| [`references/05-ssr-meta-frameworks.md`](references/05-ssr-meta-frameworks.md)           | 11 SSR 与元框架 (`SSR`)                                  | 通用 SSR 请求隔离与水合一致性、Next.js App Router 边界、Nuxt payload 复用、SvelteKit `load`     |
| [`references/06-api-async.md`](references/06-api-async.md)                               | 12 网络与异步 (`API` / `ASYNC`)                          | `fetch` 异常分层与运行时契约校验、非幂等提交防重、竞态令牌与 `AbortController`                  |
| [`references/07-ux-a11y.md`](references/07-ux-a11y.md)                                   | 13 UI / 交互 / 无障碍 (`UX` / `A11Y`)                    | 加载/空/错/恢复态、表单错误定位、键盘焦点与动态重绘焦点恢复、实时状态语义、动效降级             |
| [`references/08-perf-security.md`](references/08-perf-security.md)                       | 14 兼容与性能 (`PERF`)、15 安全 (`SEC`)                  | 浏览器基线与渐进增强、性能测量口径、定时器/监听清理、防 XSS 注入、敏感配置与鉴权边界            |
| [`references/09-engineering-architecture.md`](references/09-engineering-architecture.md) | 16 工程环境 (`ENG`)、17 架构 (`ARCH`)                    | Node/锁文件可复现安装、构建目标与许可治理、模块依赖方向、Monorepo 边界                          |
| [`references/10-testing-ai-gates.md`](references/10-testing-ai-gates.md)                 | 18 测试 (`TEST`)、19 AI 协同 (`AGT`)、20 门禁 (`GATE`)   | 可控 Promise 测试、真实浏览器行为断言、AI 交付诚实披露与防绕过、静态门禁与正反例覆盖            |
| [`references/11-gate-dictionary.md`](references/11-gate-dictionary.md)                   | 全部 50 条规则与可执行门禁速查表                         | 快速定位任意 `FE-XXX-NNN` 等级、静态检查器规则键、测试覆盖方式与人工评审边界                    |

---

## 高频 AI 反模式快速阻断

- 切勿在 `<form>` 内省略 `<button type="button">`（`FE-HTML-001`）或用 `<div>` 假装按钮（`FE-HTML-002`）。
- 切勿用 `||` 覆盖合法 `0`/`false`/`""`（`FE-GEN-001`），切勿使用显式 `any` 或无校验 `as` 断言跳过接口校验（`FE-TS-002`、`FE-API-001`）。
- 切勿留下悬空 Promise（`FE-TS-001`）、空 `catch {}`（`FE-JS-002`）或未清理的定时器/监听器/异步竞态（`FE-ASYNC-001`、`FE-PERF-003`）。
- 切勿在 Effect/Watch 中同步可计算派生值（`FE-CMP-001`、`FE-REACT-003`），切勿在 SSR 服务端使用模块级可变单例存放请求态（`FE-SSR-001`、`FE-SSR-004`）。
- 切勿注入未消毒 HTML 或在前端暴露后端密钥（`FE-SEC-001`、`FE-SEC-002`）。
- 切勿在动态重绘时把键盘焦点丢给 `document.body`（`FE-A11Y-001`）或在 `320px` 视口产生整页横向滚动（`FE-CSS-002`）。

---

## 交付前强制自检与诚实披露（`FE-AGT-001`、`FE-AGT-003`）

1. **禁止规避门禁**：严禁通过关闭 ESLint/Stylelint 规则、降级为 warning、扩大忽略范围、删减断言、`--force`/`--legacy-peer-deps` 或 `|| true` 制造假通过。
2. **分项披露验证证据**：分别报告格式、静态检查、类型检查、单元测试、构建与真实浏览器 E2E 的命令、退出码与结果，不得以编译通过、Mock 或静态截图冒充真实端到端交互。
3. **如实说明未验证范围**：明确写出未执行的验证项（例如未实测 Firefox/Safari、未实测真实读屏器、未触发远端 CI、未在 IDE 桌面 GUI 实测）。
