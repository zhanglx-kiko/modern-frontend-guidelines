# 框架、工具链与依赖兼容性矩阵（v1.0.1）

本文档记录《现代前端开发手册（凌霄版）》仓库当前锁定并实测通过的运行时、检查器、文档站与四大框架样板版本组合，以及依赖隔离原因（对应 [ADR-05](./architecture-and-decisions.md)）。

## 1. 根目录核心工程基线（`package.json`）

| 组件                                  | 锁定版本                                | 许可证           | 关键兼容性说明                                                                         |
| ------------------------------------- | --------------------------------------- | ---------------- | -------------------------------------------------------------------------------------- |
| Node.js                               | `^24.15.0`（主验证基线 `24.24.0 LTS`）  | MIT              | 满足 Stylelint 18 与 Nuxt 4 对 Node 24 的最低要求（`>=24.15.0`）                       |
| npm                                   | `11.21.3`（声明 `^11.0.0`）             | Artistic-2.0     | 严格使用精确锁文件复现安装，禁止 `--force` / `--legacy-peer-deps`                      |
| TypeScript                            | `6.0.3`                                 | Apache-2.0       | 匹配 `typescript-eslint@8.76.0`（`<6.1`）及 Angular 22（`>=6.0 <6.1`）；本阶段不升 7.x |
| ESLint                                | `10.17.0`                               | MIT              | Flat Config，覆盖 JS/MJS、TS（type-checked）、React `.tsx` 与 Vue `.vue`               |
| typescript-eslint                     | `8.76.0`                                | MIT              | 类型感知规则绑定 `tsconfig.app.json` / `tsconfig.node.json` / `tsconfig.fixtures.json` |
| eslint-plugin-react-hooks             | `7.1.1`                                 | MIT              | 原生支持 ESLint 10，检查 `FE-REACT-002` 与 `FE-REACT-007`                              |
| eslint-plugin-vue + vue-eslint-parser | `10.13.0` / `10.5.1`                    | MIT              | 原生支持 ESLint 10，检查 `FE-VUE-001`                                                  |
| Stylelint                             | `18.2.0`                                | MIT              | 检查 `FE-CSS-001` 与 `FE-CSS-002` 及基础样式质量规则                                   |
| Prettier                              | `3.10.3`                                | MIT              | 独占全仓排版，通过 `eslint-config-prettier` 消除冲突                                   |
| Vite / Vitest / Playwright / Ajv      | `8.4.3` / `5.1.2` / `1.66.0` / `8.20.0` | MIT / Apache-2.0 | 原生 TS Explorer 构建、单测、Chromium E2E 与 JSON Schema Draft-07 校验                 |

## 2. 隔离依赖子项目矩阵

文档站使用 Vite 6，根仓与 SvelteKit 3 使用 Vite 8。为隔离这些版本和各框架 CLI 的依赖约束，以下五个子项目分别维护自己的 `package.json` 与 `package-lock.json`。

| 子项目目录             | 核心框架 / 工具锁定版本                                                                                           | TypeScript | 独立验证命令                                                             | 根仓统一编排入口                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------ | ------------------------------------------- |
| `site/`                | VitePress `1.6.4`（覆盖锁定 Vite `6.4.6`）                                                                        | —          | `npm --prefix site run build`                                            | `npm run docs:build && npm run verify:docs` |
| `examples/react-next/` | React `19.3.1` + Next.js `16.5.2`                                                                                 | `6.0.3`    | `typecheck` / `test` / `build` / `start`（静态 lint 由根仓 ESLint 覆盖） | `npm run verify:examples`                   |
| `examples/vue-nuxt/`   | Vue `3.5.47` + Nuxt `4.7.1` + `vue-tsc 3.4.2`                                                                     | `6.0.3`    | `typecheck` / `test` / `build` / `start`（静态 lint 由根仓 ESLint 覆盖） | `npm run verify:examples`                   |
| `examples/angular/`    | Angular `22.3.3` + CLI `22.3.1` + `angular-eslint 22.8.0` + RxJS `7.8.2`                                          | `6.0.3`    | `lint` / `typecheck` / `test` / `build` / `start`（构建后静态预览）      | `npm run verify:examples`                   |
| `examples/svelte-kit/` | Svelte `5.61.1` + SvelteKit `3.5.2` + `adapter-node 6.0.7` + `svelte-check 4.8.1` + `eslint-plugin-svelte 3.24.1` | `6.0.3`    | `check` / `lint` / `test` / `build` / `start`                            | `npm run verify:examples`                   |

文档站通过 `site/package.json` 的 `overrides` 将 VitePress 1.6.4 依赖的 Vite 固定为 `6.4.6`，以修复 Vite 5 和 esbuild 0.21 的已知依赖告警。VitePress 上游声明的范围为 `^5.4.14`，本仓采用的版本超出该范围。`@vitejs/plugin-vue@5.2.4` 支持 Vite 6。升级 VitePress 时应优先恢复上游支持的依赖组合，重新执行 `npm --prefix site ci`、`npm run docs:build` 与 `npm run verify:docs`，复查双语搜索、规则锚点及移动端导航。

## 3. 编译目标与浏览器实测边界

- **原生 TS 编译与构建基线**：ES2022 + strict TypeScript；参考现代浏览器目标为 Chrome 111+、Edge 111+、Firefox 114+、Safari 16.4+。
- **真实浏览器实测范围**：当前自动化 E2E 仅在 **Playwright Chromium**（桌面 `1280px` 与移动端 `320px` CSS 视口）上实机验证，**未**将构建目标宣称为已完成 Firefox / Safari / 真实移动设备或真实读屏器的实测覆盖。
