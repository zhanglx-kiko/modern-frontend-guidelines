# Svelte 5 + SvelteKit 3 SSR 样板（`examples/svelte-kit/`）

本样板演示如何在 **Svelte 5.61.1 + SvelteKit 3.5.2 + `@sveltejs/adapter-node` 6.0.7 + TypeScript 6.0.3** 中落地《现代前端开发手册（凌霄版）》的核心条款。

## 对应手册规则与真实架构边界

- **`FE-SVELTE-001`**：使用 `$state` 管理权威输入状态，使用纯 `$derived` 计算可见规则、选中详情与当前校验结果是否仍与本地清单匹配，绝不用 `$effect` 镜像派生状态。
- **`FE-SVELTE-002`**：`$effect` 仅用于挂载后恢复 `localStorage` 与绑定全局 `/` 快捷键监听，并显式返回 `window.removeEventListener` 清理函数。
- **`FE-SSR-001` / `FE-SSR-004`**：`src/routes/+page.server.ts` 逐请求解析 `?viewer=`（优先）与 `x-demo-viewer` 演示视角请求头，零模块级可变用户状态；不向客户端暴露服务端敏感信息。
- **`FE-API-001` / `FE-API-002` / `FE-UX-002`**：
  - **本地收藏与服务端校验明确职责拆分**：收藏清单持久化在当前浏览器 `localStorage`（按演示视角隔离 key，支持刷新恢复、清空与存储不可用告警）；渐进增强表单 Action `?/validate` 为**无状态服务端清单校验**，对照正式规则目录校验编号格式与存在性并返回等级统计（不伪造服务端持久化）。
  - 自定义 `onsubmit` 监听器在请求发出前建立同步防重入锁，提交期间禁用提交按钮并展示忙碌状态；快速双击或连续按 Enter 只发送 1 次 POST；清单变更（包括在途变更）后旧校验结果立即失效。
  - 原生 POST 可勾选规则、查看服务端拒绝并修正。启用脚本后用 `$app/forms` 的 `deserialize` 处理回执，等头和读体共享 8 秒上限。取消、超时、身份切换与卸载都会释放旧请求。锁定 Kit 版本的默认增强可能在 `AbortError` 时跳过结果回调，因此由监听器管理取消和解锁。

## 技术栈与锁定版本

- Svelte `5.61.1` / SvelteKit `3.5.2` / `@sveltejs/adapter-node` `6.0.7`
- `svelte-check` `4.8.1` / `eslint-plugin-svelte` `3.24.1`
- TypeScript `6.0.3` / Vite `8.4.3` / Node.js `^24.15.0`（主验证基线 `24.24.0`）

## 独立安装、构建与运行

请在样板目录 `examples/svelte-kit` 中执行（开始前确保仓库根已完成 `npm run generate` 生成 `generated/explorer/index.json`）：

```bash
cd examples/svelte-kit
npm ci
npm run check
npm run lint
npm run test
npm run build
npm run start
```

- **本地访问地址**：`http://127.0.0.1:3104`（`scripts/start.mjs` 跨平台默认设置 `HOST=127.0.0.1`、`PORT=3104`、`ORIGIN=http://127.0.0.1:3104`，在 Windows PowerShell 与 Linux/macOS bash 中均可直接 `npm run start`，亦可通过环境变量覆盖；开发模式 `npm run dev` 同样监听端口 `3104`）。
- **演示请求隔离查询**：`http://127.0.0.1:3104/?viewer=bob_dev` 或附加 HTTP 请求头 `x-demo-viewer: bob_dev`（`?viewer` 优先于请求头）。
- **停止服务**：在运行 `npm run start` / `npm run dev` 的终端按 `Ctrl+C`。
- **仓库根目录统一验收**：`npm run verify:examples`（或仅运行本样板：`node ./scripts/verify-examples.mjs --only=svelte-kit`）。

## 已知边界与教学说明

- 本样板无后端数据库：勾选记录仅保存于当前浏览器 `localStorage`，更换浏览器或清理站点数据会重新开始；表单 Action 仅执行真实目录校验与等级统计。
- `x-demo-viewer` 与 `?viewer=` 仅用于演示 SSR 请求隔离与无跨请求串话，不得作为生产认证机制。
