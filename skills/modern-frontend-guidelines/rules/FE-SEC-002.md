# FE-SEC-002 · Never embed secrets in frontend bundles or public env vars; keep private credentials server-side

**执行摘要** 严禁在前端产物与公开环境变量中内嵌密钥，私有凭据只留服务端。

> v1.0.1 · 【强制】 · Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data and keep private secrets strictly server-side behind authenticated BFF routes.

**适用** 宿主 browser/node/universal；阶段 authoring/build/ssr/client-runtime/delivery；语言 typescript/javascript/html；浏览器 所有现代桌面与移动浏览器及前端构建与元框架工具链（Vite、Next.js、Nuxt、SvelteKit 等）

**场景信号** 前端公开环境变量前缀划分、第三方私有密钥隔离与服务端 BFF 转发

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SEC-002 原条款](../references/08-perf-security.md#fe-sec-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SEC-002`。

## 执行要求摘录

本条的 Node 面只覆盖随前端交付的 BFF/服务端路由代码；纯后端服务自身的密钥托管不在本条范围，由后端规范管，不要把本条读成“服务端代码不许持有密钥”。外链新窗口边界见 `FE-SEC-008`，日志脱敏见 `FE-SEC-009`。

## 验证方法

静态检查 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体
- 核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口

**例外** 私有密钥禁止进入前端产物不允许豁免；仅明确设计为公开分发的前端站点标识存在适用界定说明。

**关联规则** [FE-SEC-003](./FE-SEC-003.md)、[FE-SEC-004](./FE-SEC-004.md)、[FE-SEC-001](./FE-SEC-001.md)、[FE-SEC-005](./FE-SEC-005.md)、[FE-SEC-008](./FE-SEC-008.md)、[FE-SEC-009](./FE-SEC-009.md)、[FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-002](./FE-SSR-002.md)、[FE-ENG-002](./FE-ENG-002.md)、[FE-SEC-006](./FE-SEC-006.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
