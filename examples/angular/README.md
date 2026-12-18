# Angular 22 Standalone + Signals 样板（`examples/angular/`）

本样板演示如何在 **Angular 22.3.3 + Angular CLI 22.3.1 + angular-eslint 22.8.0 + TypeScript 6.0.3** 中落地《现代前端开发手册（凌霄版）》的核心条款。

## 对应手册规则

- **`FE-ANG-001`**：采用 Standalone 组件、`ChangeDetectionStrategy.OnPush`、Signals（`signal` / 纯 `computed` / `input.required` / `output`），可见列表与去抖检索状态提示均由纯 `computed()` 实时派生，避免筛选等级变化后遗留陈旧计数。
- **`FE-ANG-002`**：通过 `DestroyRef` + `takeUntilDestroyed()` 自动解绑 RxJS `queryStream$` 订阅，并在组件销毁回调中 `abort()` 在途网络请求及取消待执行动画帧。
- **`FE-API-001` / `FE-API-002` / `FE-UX-001` / `FE-HTML-001`**：通过 `parseAngularRulesPayload(unknown)` 校验索引契约，附带 15 秒显式请求超时与失败重试恢复；启用 `strictTemplates: true` 与 `angular-eslint` 模板无障碍规则；空态“清空筛选并恢复列表”按钮触发后，仅在焦点位于即将销毁的空态区域时于下一帧恢复焦点至搜索框，绝不抢夺用户已主动移走的焦点。

## 技术栈与锁定版本

- `@angular/core` / `@angular/common` / `@angular/platform-browser` / `@angular/compiler-cli` `22.3.3`
- `@angular/build` / `@angular/cli` `22.3.1`
- `angular-eslint` `22.8.0` / `rxjs` `7.8.2`
- TypeScript `6.0.3` / Node.js `^24.15.0`（主验证基线 `24.24.0`）

## 独立安装、构建与运行

请在样板目录 `examples/angular` 中执行（开始前确保仓库根已完成 `npm run generate` 生成 `generated/explorer/index.json`）：

```bash
cd examples/angular
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
npm run start
```

- **本地预览地址**：`http://127.0.0.1:3103`（`npm run start` / `npm run preview` 使用 `scripts/preview.mjs` 提供构建产物静态服务，可通过 `HOST` / `PORT` 环境变量覆盖；开发模式 `npm run dev` 同样监听 `http://127.0.0.1:3103`）。
- **停止服务**：在运行 `npm run start` / `npm run dev` 的终端按 `Ctrl+C`。
- **仓库根目录统一验收**：`npm run verify:examples`（或仅运行本样板：`node ./scripts/verify-examples.mjs --only=angular`）。

## 已知边界与教学说明

- 本样板定位为客户端 SPA（CSR）教学样板，通过 `npm run sync:rules` 将 `generated/explorer/index.json` 同步到 `public/rules-index.json`（已纳入 `.gitignore`，构建时自动生成）；暂未引入 Angular SSR。
- 页面中的“已收藏（本页内存）”仅用于演示 Signals 状态切换，不持久化到后端或浏览器存储。
