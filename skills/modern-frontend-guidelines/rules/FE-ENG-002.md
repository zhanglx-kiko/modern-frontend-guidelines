# FE-ENG-002 · Separate build targets, runtime capabilities, and the tested scope

**执行摘要** 明确构建编译目标、运行时能力与实测范围。

> v1.0.1 · 【推荐】 · Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline. Public env-var secrets are governed by FE-SEC-002 and dependency evaluation by FE-ENG-003.

**适用** 宿主 browser/node/universal；阶段 authoring/build/delivery；语言 typescript/javascript/css/any；浏览器 Baseline Widely Available（能力评估参考；语法编译目标不等于实机多浏览器验证）

**场景信号** 浏览器兼容基线声明、构建目标配置与运行时 Web API 降级策略；新增第三方前端依赖的必要性、许可证与供应链维护评审

## 正文规定

1. **严格区分构建编译目标、运行时能力与实测范围**：
   - **构建编译目标**（如 TypeScript `target`、Vite `build.target`、CSS 降级目标）仅控制源码语法降级，**通常不会自动为缺失的浏览器 Web API 或标准库新增方法注入运行时 polyfill**；
   - 选用浏览器运行时 API 与 CSS 特性时，参考 **Web Platform Baseline** 评估支持状态：优先采用 `Widely Available` 特性；对 `Newly Available` 或实验性能力必须显式实施运行时特性检测与渐进降级，或经评估引入受控 polyfill；
   - 严禁把“配置了 `chrome111` / `firefox114` / `safari16.4` 构建目标”宣称为“已在上述全部浏览器实机测试通过”。
2. **公开环境变量与密钥边界见主条 FE-SEC-002**：公开变量下发时机与密钥禁入统一按 FE-SEC-002 执行，本条不重复规定。
3. **第三方依赖评估见主条 FE-ENG-003**：新增/升级依赖的必要性、许可、维护、安装脚本、传递依赖与包体评估统一按 FE-ENG-003 执行并留痕，本条不重复规定，避免两处维护漂移。

## 验证方法

人工评审 · 仅人工评审

- 核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill
- 核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策
- 核对新增第三方依赖已按主条 FE-ENG-003 完成评估留痕（本条不重复核查其细项）

**例外** 受控封闭运行时环境或隔离实验分支可按实际宿主调整浏览器基线与依赖评估流程。

**关联规则** [FE-ENG-001](./FE-ENG-001.md)、[FE-ENG-003](./FE-ENG-003.md)、[FE-PERF-001](./FE-PERF-001.md)、[FE-SEC-002](./FE-SEC-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ENG-002 原条款](../references/09-engineering-architecture.md#fe-eng-002)，读到下一条规则前停止。
