# FE-ENG-002 · Separate build targets, runtime capabilities, and env boundaries

**执行摘要** 明确构建编译目标、运行时能力与环境变量边界。

> v1.0.0 · 【推荐】 · Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline, and keep server secrets out of public client build env vars. Dependency evaluation is governed by FE-ENG-003.

**适用** 宿主 browser/node/universal；阶段 authoring/build/delivery；语言 typescript/javascript/css/any；浏览器 Baseline Widely Available（能力评估参考；语法编译目标不等于实机多浏览器验证）

**场景信号** 浏览器兼容基线声明、构建目标配置与运行时 Web API 降级策略；客户端公开构建变量与服务端敏感配置隔离；新增第三方前端依赖的必要性、许可证与供应链维护评审

## 正文规定

1. **严格区分构建编译目标、运行时能力与实测范围**：
   - **构建编译目标**（如 TypeScript `target`、Vite `build.target`、CSS 降级目标）仅控制源码语法降级，**通常不会自动为缺失的浏览器 Web API 或标准库新增方法注入运行时 polyfill**；
   - 选用浏览器运行时 API 与 CSS 特性时，参考 **Web Platform Baseline** 评估支持状态：优先采用 `Widely Available` 特性；对 `Newly Available` 或实验性能力必须显式实施运行时特性检测与渐进降级，或经评估引入受控 polyfill；
   - 严禁把“配置了 `chrome111` / `firefox114` / `safari16.4` 构建目标”宣称为“已在上述全部浏览器实机测试通过”。
2. **严守客户端公开环境变量与服务端凭据边界**：
   - 公开变量的下发时机按框架核对，别一概写成构建期内联：Vite `VITE_*` 和 Next.js `NEXT_PUBLIC_*` 在生产构建时替换进客户端资源；Nuxt 4 `runtimeConfig.public` 可在服务端运行时由 `NUXT_PUBLIC_*` 覆盖并随页面载荷公开，预渲染静态文件则在生成时固化；SvelteKit 3 用 `defineEnvVars` 声明 `public: true` 后从 `$app/env/public` 读取，`static: true` 构建时内联，默认动态变量运行时读取；**无论何时下发，只允许存放非敏感的公开配置**（如公开 API 根路径、公开站点标识、功能开关）；
   - 严禁将第三方私有 API Key、签名密钥、管理员 Token 或内部数据库连接信息通过客户端公开变量下发，亦不得在源码中硬编码默认密钥兜底；敏感调用必须由受控服务端或 BFF 代理完成。
3. **第三方依赖评估见主条 FE-ENG-003**：新增/升级依赖的必要性、许可、维护、安装脚本、传递依赖与包体评估统一按 FE-ENG-003 执行并留痕，本条不重复规定，避免两处维护漂移。

## 验证方法

人工评审 · 仅人工评审

- 核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill
- 核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策
- 核对带客户端暴露前缀的环境变量（Vite 的 VITE_\*、Next.js 的 NEXT_PUBLIC_\*、Nuxt 的 NUXT_PUBLIC_\*、SvelteKit 经 `defineEnvVars` 声明 `public: true` 的变量）仅包含可公开配置，不含密钥、私密令牌、数据库地址或内部签名凭据

**例外** 受控封闭运行时环境或隔离实验分支可按实际宿主调整浏览器基线与依赖评估流程，但任何面向浏览器分发的环境变量均不允许携带服务端密钥。

**关联规则** [FE-ENG-001](./FE-ENG-001.md)、[FE-ENG-003](./FE-ENG-003.md)、[FE-PERF-001](./FE-PERF-001.md)、[FE-SEC-002](./FE-SEC-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ENG-002 原条款](../references/09-engineering-architecture.md#fe-eng-002)，读到下一条规则前停止。
