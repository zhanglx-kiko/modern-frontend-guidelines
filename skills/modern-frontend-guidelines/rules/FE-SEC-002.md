# FE-SEC-002 · Never embed secrets in frontend bundles or public env vars, and enforce external link and log redaction boundaries

**执行摘要** 严禁在前端产物与公开环境变量中内嵌密钥，并守住外部链接与日志脱敏边界。

> v1.0.0 · 【强制】 · Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data, keep private secrets strictly server-side, protect external target="_blank" links with rel="noopener noreferrer", and redact Authorization/Cookie credentials from client logs.

**适用** 宿主 browser/node/universal；阶段 authoring/build/ssr/client-runtime/delivery；语言 typescript/javascript/html；浏览器 所有现代桌面与移动浏览器及前端构建与元框架工具链（Vite、Next.js、Nuxt、SvelteKit 等）

**场景信号** 前端公开环境变量前缀划分、第三方私有密钥隔离与服务端 BFF 转发；外部链接新窗口打开（target="_blank"）与前端日志/错误遥测敏感头脱敏

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SEC-002 原条款](../references/08-perf-security.md#fe-sec-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SEC-002`。

## 执行要求摘录

**故障证据也有数据边界。** 表单失败只记录允许的错误码、字段名和可公开的追踪标识。直接复制请求体、带签名的下载地址、整条异常或预览截图，可能把输入内容带入工单和持久日志。

## 验证方法

静态检查 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体
- 核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口
- 核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）

**例外** 私有密钥禁止进入前端产物及前端日志脱敏红线不允许豁免；仅明确设计为公开分发的前端站点标识或受控同源协作弹窗存在适用界定说明。

**关联规则** [FE-SEC-003](./FE-SEC-003.md)、[FE-SEC-004](./FE-SEC-004.md)、[FE-SEC-001](./FE-SEC-001.md)、[FE-SEC-005](./FE-SEC-005.md)、[FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-002](./FE-SSR-002.md)、[FE-ENG-002](./FE-ENG-002.md)、[FE-SEC-006](./FE-SEC-006.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
