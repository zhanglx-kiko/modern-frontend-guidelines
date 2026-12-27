---
id: FE-ENG-002
titleZh: 明确构建编译目标、运行时能力与环境变量边界
titleEn: Separate build targets, runtime capabilities, and env boundaries
summaryEn: 'Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline, and keep server secrets out of public client build env vars. Dependency evaluation is governed by FE-ENG-003.'
level: 推荐
chapter: '16'
domain: ENG
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - build
    - delivery
  languages:
    - typescript
    - javascript
    - css
    - any
  browserBaseline: Baseline Widely Available（能力评估参考；语法编译目标不等于实机多浏览器验证）
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 浏览器兼容基线声明、构建目标配置与运行时 Web API 降级策略
    - 客户端公开构建变量与服务端敏感配置隔离
    - 新增第三方前端依赖的必要性、许可证与供应链维护评审
sources:
  - key: webdev-baseline
    basis: 'web.dev Web Platform Baseline 将跨核心浏览器引擎支持度划分为 Widely Available 与 Newly Available 等清晰状态，可作为判断 Web 平台特性可用性与渐进增强边界的客观参考。'
    boundary: 'Baseline 反映主流浏览器引擎的规范支持阶段，并不意味着打包工具的 build.target 会自动注入缺失的运行时 API polyfill，也不替代在目标真实设备与浏览器上的兼容验证。'
  - key: vite-env
    basis: 'Vite 官方文档说明，VITE_* 环境变量会在构建时替换进客户端源码，只有公开值可以使用该前缀。'
    boundary: '仅适用于 Vite 的 import.meta.env 注入机制；不能据此推断其他框架的配置下发时机。'
  - key: nextjs-environment-variables
    basis: 'Next.js 官方文档说明，NEXT_PUBLIC_* 变量在 next build 时被内联到浏览器 JavaScript，未带该前缀的变量只在服务端可用。'
    boundary: '仅适用于 Next.js App Router 的环境变量机制；运行时服务端配置仍须通过服务端代码按需下发。'
  - key: nuxt-runtime-config
    basis: 'Nuxt 4 Runtime Config 将 runtimeConfig.public 作为客户端可见配置，并允许符合命名规则的 NUXT_PUBLIC_* 环境变量在服务端运行时覆盖已声明值。'
    boundary: '服务端运行时下发与预渲染静态文件不同；预渲染后客户端收到的公开值不能随静态文件部署环境自动改变。'
  - key: sveltekit-public-env
    basis: 'SvelteKit 3 官方环境变量指南使用 @sveltejs/kit/env 的 defineEnvVars 显式声明变量，只有 public: true 的变量可通过 $app/env/public 读取；static: true 在构建时内联，默认动态变量在应用运行时读取。'
    boundary: '适用于锁定的 SvelteKit 3.x（defineEnvVars、public: true 与 $app/env/public 已按 SvelteKit 3 官方环境变量指南核验；框架升级时须按新版本官方文档复核）；$env/static/public 与 $env/dynamic/public 在 SvelteKit 3 已弃用、在 SvelteKit 4 移除，不得作为 SvelteKit 3 的推荐路径。公开变量仍不得包含秘密。'
  - key: lx-engineering-policy
    basis: '凌霄版构建治理建议：严格区分语法编译目标、运行时 API 能力与实测范围，严禁向客户端公开环境变量注入服务端密钥。依赖引入评估的主条为 FE-ENG-003，本条只保留交叉引用。'
    boundary: '本条属于【推荐】级工程实践；具体支持的浏览器清单、组织许可白名单与敏感配置扫描策略应结合项目安全合规基线执行。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '构建配置与兼容性口径是否混淆、前端公开环境变量是否混入敏感凭据以及新增依赖的许可证和维护健康度评估，需结合构建配置、构建产物审查与依赖变更评审记录人工核验。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill'
    - '核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策'
    - '核对带客户端暴露前缀的环境变量（Vite 的 VITE_*、Next.js 的 NEXT_PUBLIC_*、Nuxt 的 NUXT_PUBLIC_*、SvelteKit 经 `defineEnvVars` 声明 `public: true` 的变量）仅包含可公开配置，不含密钥、私密令牌、数据库地址或内部签名凭据'
    - '核对新增第三方依赖已按主条 FE-ENG-003 完成评估留痕（本条不重复核查其细项）'
exceptions:
  allowed: true
  summary: '受控封闭运行时环境或隔离实验分支可按实际宿主调整浏览器基线与依赖评估流程，但任何面向浏览器分发的环境变量均不允许携带服务端密钥。'
  conditions:
    - '明确限定在单一受控内核运行的内网终端或桌面容器（如固定版本 Electron），可依据实测内核版本采用高于 Baseline Widely Available 的特性，但须在工程文档写明宿主前提'
    - '一次性原型验证分支可临时评估候选第三方库，但合并进入主干或生产发布前必须补齐许可证、维护状态与包体核查'
  approvalAndVerification: '在项目依赖台账或变更说明中记录宿主基线或新增依赖评估依据，并通过检索构建产物确认未打包进敏感凭据字面量。'
relatedRules:
  - FE-ENG-001
  - FE-ENG-003
  - FE-PERF-001
  - FE-SEC-002
keywords:
  zh:
    - 构建目标
    - 运行时能力
    - Baseline
    - 环境变量边界
    - 第三方依赖治理
    - 开源许可证
  en:
    - build target
    - runtime capability
    - web platform baseline
    - env variable boundary
    - dependency governance
    - license compliance
---

## 正文规定

1. **严格区分构建编译目标、运行时能力与实测范围**：
   - **构建编译目标**（如 TypeScript `target`、Vite `build.target`、CSS 降级目标）仅控制源码语法降级，**通常不会自动为缺失的浏览器 Web API 或标准库新增方法注入运行时 polyfill**；
   - 选用浏览器运行时 API 与 CSS 特性时，参考 **Web Platform Baseline** 评估支持状态：优先采用 `Widely Available` 特性；对 `Newly Available` 或实验性能力必须显式实施运行时特性检测与渐进降级，或经评估引入受控 polyfill；
   - 严禁把“配置了 `chrome111` / `firefox114` / `safari16.4` 构建目标”宣称为“已在上述全部浏览器实机测试通过”。
2. **严守客户端公开环境变量与服务端凭据边界**：
   - 公开变量的下发时机按框架核对，别一概写成构建期内联：Vite `VITE_*` 和 Next.js `NEXT_PUBLIC_*` 在生产构建时替换进客户端资源；Nuxt 4 `runtimeConfig.public` 可在服务端运行时由 `NUXT_PUBLIC_*` 覆盖并随页面载荷公开，预渲染静态文件则在生成时固化；SvelteKit 3 用 `defineEnvVars` 声明 `public: true` 后从 `$app/env/public` 读取，`static: true` 构建时内联，默认动态变量运行时读取；**无论何时下发，只允许存放非敏感的公开配置**（如公开 API 根路径、公开站点标识、功能开关）；
   - 严禁将第三方私有 API Key、签名密钥、管理员 Token 或内部数据库连接信息通过客户端公开变量下发，亦不得在源码中硬编码默认密钥兜底；敏感调用必须由受控服务端或 BFF 代理完成。
3. **第三方依赖评估见主条 FE-ENG-003**：新增/升级依赖的必要性、许可、维护、安装脚本、传递依赖与包体评估统一按 FE-ENG-003 执行并留痕，本条不重复规定，避免两处维护漂移。

## 原因与典型错误后果

- **混淆编译目标与运行时能力**：在源码里调用较新的 Web API（例如某些新型标准集合方法或实验性 DOM API），构建顺利通过但旧版支持浏览器运行期直接抛出 `TypeError`，导致核心页面白屏；
- **环境变量越界泄漏凭据**：开发者图省事给私密凭证加上 `VITE_` 或 `NEXT_PUBLIC_` 前缀后，密钥随 `assets/*.js` 公开发布到 CDN，任何用户打开开发者工具即可提取并滥用配额或入侵后端；
- **依赖无序膨胀与供应链风险**：为几行简单格式化或校验逻辑引入多年停更、许可不明或携带数十个深层传递依赖的包，会显著增大首屏 JS 体积、拖慢构建并扩大安全漏洞与合规风险面。

## 正例

```ts
// 1. 清晰隔离客户端公开配置：缺失必需配置时显式报错，绝不硬编码私钥或敏感默认值
export interface PublicRuntimeConfig {
  readonly apiBaseUrl: string;
  readonly appEnv: 'development' | 'staging' | 'production';
}

export function readPublicConfig(env: Record<string, string | undefined>): PublicRuntimeConfig {
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(apiBaseUrl ?? '');
  } catch {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  if (
    (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  // appEnv 同为必需配置：缺失时显式报错，不默认 development——生产构建漏配时静默标成开发环境比报错更危险
  const rawEnv = env.VITE_APP_ENV?.trim();
  if (rawEnv !== 'development' && rawEnv !== 'staging' && rawEnv !== 'production') {
    throw new Error(`Missing or unsupported VITE_APP_ENV value: ${rawEnv ?? '(missing)'}`);
  }
  // 返回规范化值且去掉尾斜杠（URL.href 会给无路径的 base 补 '/'），调用方拼 `${apiBaseUrl}/orders` 不会出现双斜杠
  return { apiBaseUrl: parsedUrl.href.replace(/\/$/, ''), appEnv: rawEnv };
}

// 2. 运行时特性检测：不依赖 build.target 猜测浏览器必然具备某项运行时 API
export async function copyShareLink(url: string): Promise<'copied' | 'manual-fallback'> {
  const writeText =
    typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function'
      ? navigator.clipboard.writeText.bind(navigator.clipboard)
      : undefined;
  if (!writeText) {
    return 'manual-fallback';
  }
  try {
    await writeText(url);
    return 'copied';
  } catch (error) {
    const errorName =
      error && typeof error === 'object' && 'name' in error && typeof error.name === 'string'
        ? error.name
        : undefined;
    if (errorName === 'NotAllowedError' || errorName === 'SecurityError') {
      return 'manual-fallback';
    }
    throw error;
  }
}
```

## 反例

```ts
// 违规 1：将私密网关密钥放入客户端公开变量，并在缺失时硬编码默认密钥
const SECRET_API_KEY = import.meta.env.VITE_INTERNAL_ADMIN_SECRET || 'sk-prod-hardcoded-fallback';

// 违规 2：误以为配置了现代 build.target 就一定存在对应运行时 API，不做任何能力检测直接调用
export async function sendSignedAudit(payload: unknown): Promise<void> {
  await navigator.clipboard.writeText(JSON.stringify(payload));
  await fetch('/api/audit', {
    method: 'POST',
    headers: { 'X-Admin-Secret': SECRET_API_KEY },
    body: JSON.stringify(payload)
  });
}
```

上述反例将私有密钥明文打入前端静态包并附带硬编码后门默认值，同时未核查目标运行环境的 `navigator.clipboard` 可用性（在非安全上下文或受限宿主下会直接抛出运行期异常）。

## 例外与不适用条件

- 仅在受控内网固定内核容器（如明确锁死版本号的内部桌面壳）中运行的应用，可根据实测固定内核版本使用对应运行时 API，但仍须在架构文档注明适用宿主限制。
- 面向公开客户端的敏感凭据隔离属于安全底线，不可因开发便捷性将服务端私钥注入前端公开环境变量。
- 纯构建期 Node 开发依赖不计入浏览器首屏包体，但仍须核查开源许可证、Node 兼容范围与供应链来源可靠性。

## 检查方式与覆盖边界

- **仅人工审核（`manual-only`）**：构建目标声明与实际运行时能力是否匹配、公开环境变量语义是否涉密以及第三方包维护健康度与许可证业务适配性，无法由通用语法 linter 自动判定。
- 建议结合 PR 依赖审查清单、构建产物敏感关键词检索以及浏览器真实运行测试共同把关。
