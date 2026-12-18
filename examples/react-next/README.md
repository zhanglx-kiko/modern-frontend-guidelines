# React 19 + Next.js 16 App Router 样板（`examples/react-next/`）

本样板演示如何在 **React 19.3.1 + Next.js 16.5.2 App Router + TypeScript 6.0.3** 中落地《现代前端开发手册（凌霄版）》的核心条款。

## 对应手册规则与真实架构边界

- **`FE-SSR-001` / `FE-SSR-002`**：`src/app/page.tsx` 为 Server Component，逐请求解析 `searchParams`（优先）与 `x-demo-viewer` 演示视角请求头，零模块级可变用户状态；仅把最小可序列化数据传入叶子 `'use client'` 组件 `src/components/RuleChecklistClient.tsx`。演示视角标签仅用于请求隔离演示，不构成真实身份鉴权。
- **`FE-REACT-001` / `FE-REACT-002` / `FE-REACT-003`**：筛选结果与校验状态匹配均在渲染期纯计算派生（`src/lib/filter.ts`），不滥用 `useEffect` 同步镜像状态；副作用 `useEffect` 仅用于挂载后恢复 `localStorage`、绑定全局 `/` 快捷键和卸载时中止在途请求，并均带完整清理；`.tsx` 源码纳入仓库根 `eslint.config.mjs` 的 `eslint-plugin-react-hooks` 静态检查。
- **`FE-HTML-001` / `FE-API-001` / `FE-API-002` / `FE-UX-002`**：
  - **本地收藏与服务端校验明确职责拆分**：收藏清单持久化在当前浏览器 `localStorage`（按演示视角隔离 key，支持刷新恢复、清空与存储不可用告警）；`POST /api/bookmarks` 为**无状态服务端清单校验接口**，对照正式规则目录逐条校验规则编号格式与存在性并返回真实等级统计（不伪造服务端持久化，不跨请求保存可变状态）。
  - 客户端在首个 `await` 前建立同步防重入锁（`inFlightRef`）拦截快速双击/连按，附带显式 10 秒请求与响应体读取超时；当清单在校验后或在途期间发生变更，旧校验成功结果立即失效并提示重新校验。

## 技术栈与锁定版本

- React `19.3.1` / React DOM `19.3.1`
- Next.js `16.5.2`（App Router）
- TypeScript `6.0.3`
- Node.js `^24.15.0`（主验证基线 `24.24.0`）

## 独立安装、构建与运行

请在样板目录 `examples/react-next` 中执行（开始前确保仓库根已完成 `npm run generate` 生成 `generated/explorer/index.json`）：

```bash
cd examples/react-next
npm ci
npm run typecheck
npm run test
npm run build
npm run start
```

- **本地访问地址**：`http://127.0.0.1:3101`（开发模式 `npm run dev` 同样监听端口 `3101`）。
- **演示请求隔离查询**：`http://127.0.0.1:3101/?viewer=alice_01` 或附加 HTTP 请求头 `x-demo-viewer: alice_01`（`?viewer` 优先于请求头）。
- **停止服务**：在运行 `npm run start` / `npm run dev` 的终端按 `Ctrl+C`。
- **仓库根目录统一验收**：`npm run verify:examples`（或仅运行本样板：`node ./scripts/verify-examples.mjs --only=react-next`）。

## 已知边界与教学说明

- 本样板无后端数据库：勾选记录仅保存于当前浏览器 `localStorage`，更换浏览器、清空站点数据或无痕模式会重新开始；服务端仅执行真实目录校验与等级统计。
- `x-demo-viewer` 与 `?viewer=` 仅用于演示 SSR 请求隔离与无跨请求串话，不得当作生产认证方案。
