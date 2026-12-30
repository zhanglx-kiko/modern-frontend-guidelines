# Vue 3.5 + Nuxt 4.7 SSR 样板（`examples/vue-nuxt/`）

本样板演示如何在 **Vue 3.5.47 + Nuxt 4.7.1 + TypeScript 6.0.3** 中落地《现代前端开发手册（凌霄版）》的核心条款。

可用“刷新目录”重新验证当前视角。`useFetch` 设 8 秒总截止时间，关闭自动重试。请求超时后可点击“重新加载”，首屏仍复用 SSR payload。

## 对应手册规则

- **`FE-VUE-001`**：`app/components/RuleFilterCard.vue` 与 `app/app.vue` 使用纯 `computed()` 派生可见列表与状态提示文案（不把筛选计数写入 `watch` 副作用快照，避免筛选等级变化后出现陈旧计数）；子组件通过类型化 `defineProps` / `defineEmits` 通信，严禁直接修改 props；全部 `.vue` 源码受根仓 `eslint.config.mjs` 的 `eslint-plugin-vue` 静态检查保护。
- **`FE-VUE-002`**：`app/app.vue` 在 `watch` 中使用 Vue 3.5+ `onWatcherCleanup` 清理前序去抖定时器，仅更新去抖关键词状态，防止定时器泄漏与过期回写。
- **`FE-SSR-001` / `FE-SSR-003`**：
  - `server/api/rules.get.ts` 逐请求解析 `viewer`（`?viewer=` 优先于 `x-demo-viewer` 请求头，零模块级可变用户状态）。
  - `app/app.vue` 在 SSR 期间经 `useRequestHeaders(['x-demo-viewer'])` 提取并清洗公开演示视角标签，通过请求级 `useState('lingxiao-demo-viewer', ...)` 透传至水合阶段，使 `useFetch` 在仅携带请求头场景下依然保持两端 `key` 与 `query` 严格一致、零水合警告、客户端水合后零重复 `/api/rules` 请求。
- **`FE-A11Y-001` / `FE-UX-001`**：空态“清空筛选并恢复列表”按钮触发后，若焦点原本位于即将卸载的空态容器内，则在 `nextTick()` 后安全恢复焦点至搜索框，绝不落回 `<body>` 也不抢夺用户已主动移走的焦点。

## 技术栈与锁定版本

- Vue `3.5.47`
- Nuxt `4.7.1`
- `vue-tsc` `3.4.2`
- TypeScript `6.0.3`
- Node.js `^24.15.0`（主验证基线 `24.24.0`）

## 独立安装、构建与运行

请在样板目录 `examples/vue-nuxt` 中执行（开始前确保仓库根已完成 `npm run generate` 生成 `generated/explorer/index.json`）：

```bash
cd examples/vue-nuxt
npm ci
npm run typecheck
npm run test
npm run build
npm run start
```

- **本地访问地址**：`http://127.0.0.1:3102`（`scripts/start.mjs` 跨平台默认绑定 `HOST=127.0.0.1`、`PORT=3102`，可通过环境变量覆盖；开发模式 `npm run dev` 同样监听端口 `3102`）。
- **演示请求隔离查询**：`http://127.0.0.1:3102/?viewer=alice_01` 或附加 HTTP 请求头 `x-demo-viewer: alice_01`（`?viewer` 优先于请求头）。
- **停止服务**：在运行 `npm run start` / `npm run dev` 的终端按 `Ctrl+C`。
- **仓库根目录统一验收**：`npm run verify:examples`（或仅运行本样板：`node ./scripts/verify-examples.mjs --only=vue-nuxt`）。

## 构建依赖维护

`readdir-glob@3` 仍声明对 `minimatch@10` 的依赖。样板通过 `overrides` 将该分支固定到 `minimatch@11.0.31`，与 `glob` 使用同一修补版本。升级 `archiver` 或 `readdir-glob` 时，先核对上游支持范围，复测递归匹配、排除目录和点文件，再运行 `npm ci` 与根目录的 `npm run verify:examples -- --only=vue-nuxt`。上游原生支持修补版本后移除这项覆盖。

截至 2026-12-30，`npm audit` 对 `tar@7.5.24` 仍报告 1 项高危告警。依赖路径为 `nitropack` → `@vercel/nft` → `@mapbox/node-pre-gyp@2.0.3` → `tar`。在隔离副本中运行 `npm audit fix` 未能更新此依赖。安装工具按 `tar@7` 的接口调用 `tar.extract(options)` 获取写入流，直接覆盖为 `8.2.3` 会报错。

构建环境只处理可信输入，仅部署经过核验的 `.output` 产物。若项目要求依赖无高危告警，暂缓采用此样板。上游支持修补版本后，在样板目录执行 `npm ci`、`npm ls tar` 和 `npm audit`，再从仓库根目录执行 `npm run verify:examples -- --only=vue-nuxt`，复核构建产物和服务端渲染。

## 已知边界与教学说明

- 本样板页面中的“已收藏（本页内存）”仅用于演示 Vue 响应式状态交互，不持久化到后端数据库或浏览器存储。
- `x-demo-viewer` 与 `?viewer=` 仅用于演示 Nuxt SSR 请求隔离与 `useState` / `useFetch` 水合键对齐，不得用于生产认证授权。
