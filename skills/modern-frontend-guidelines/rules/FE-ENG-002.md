# FE-ENG-002 · Separate build targets, runtime capabilities, and env boundaries while governing third-party dependencies

**执行摘要** 明确构建编译目标、运行时能力与环境变量边界并审慎引入第三方依赖。

> v0.1.0 · 【推荐】 · Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline, keep server secrets out of public client build env vars, and evaluate necessity, license, and maintenance health before adding dependencies.

**适用** 宿主 browser/node/universal；阶段 authoring/build/delivery；语言 typescript/javascript/css/any；浏览器 Baseline Widely Available（能力评估参考；语法编译目标不等于实机多浏览器验证）

**场景信号** 浏览器兼容基线声明、构建目标配置与运行时 Web API 降级策略；客户端公开构建变量与服务端敏感配置隔离；新增第三方前端依赖的必要性、许可证与供应链维护评审

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-ENG-002 原条款](../references/09-engineering-architecture.md#fe-eng-002)，不要仅凭本卡摘录作出结论。

## 验证方法

人工评审 · 仅人工评审

- 核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill
- 核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策
- 核对带客户端暴露前缀的环境变量（如 VITE_\*、NEXT_PUBLIC_\*、NUXT_PUBLIC_\*、PUBLIC_\*）仅包含可公开配置，不含密钥、私密令牌、数据库地址或内部签名凭据

**例外** 受控封闭运行时环境或隔离实验分支可按实际宿主调整浏览器基线与依赖评估流程，但任何面向浏览器分发的环境变量均不允许携带服务端密钥。

**关联规则** [FE-ENG-001](./FE-ENG-001.md)、[FE-PERF-001](./FE-PERF-001.md)、[FE-SEC-002](./FE-SEC-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ENG-002 原条款](../references/09-engineering-architecture.md#fe-eng-002)，读到下一条规则前停止。
