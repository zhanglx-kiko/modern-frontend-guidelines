<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 16-17 前端工程环境、依赖治理与大型项目架构

> 本切片由《现代前端开发手册（凌霄版）v1.0.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **8** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-ENG-001` | 【强制】 | 16 | 锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装 | 静态检查 + 人工评审（node-script `check-engines-lockfile`） |
| `FE-ENG-002` | 【推荐】 | 16 | 明确构建编译目标、运行时能力与环境变量边界 | 人工评审 |
| `FE-ENG-003` | 【推荐】 | 16 | 按实际安装边界评估依赖和升级 | 人工评审 |
| `FE-ENG-004` | 【强制】 | 16 | 从最终部署清单核对环境值和源码映射 | 人工评审 |
| `FE-ARCH-001` | 【推荐】 | 17 | 明确领域模块边界、单向依赖与稳定公共导出入口 | 人工评审 |
| `FE-ARCH-002` | 【参考】 | 17 | 按真实依赖与复用边界选择仓型隔离策略并优先渐进演进 | 人工评审 |
| `FE-ARCH-003` | 【推荐】 | 17 | 把地址、请求和页面状态的裁决分开 | 人工评审 |
| `FE-ARCH-004` | 【推荐】 | 17 | 以消费者行为约束设计系统的变更 | 人工评审 |

## 第 16 章 Node.js 前端工程环境、包管理、构建与依赖治理

<a id="fe-eng-001"></a>

### FE-ENG-001【强制】锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装

- **English**: Pin supported Node LTS and package manager ranges with a single lockfile for reproducible installs
- **Summary**: Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, and forbid --force or --legacy-peer-deps to mask incompatibilities.
- **适用作用域**：宿主：node / universal；阶段：build / test / delivery；语言：any；场景：前端工程初始化、依赖升级与跨成员开发环境对齐；CI/CD 流水线干净安装与可复现构建交付
- **验证与门禁**：静态检查 + 人工评审（node-script `check-engines-lockfile`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-ENG-003`、`FE-ENG-002`、`FE-GATE-002`

#### 正文规定

1. **锁定受支持的 Node.js LTS 与包管理器兼容范围**：
   - 必须在 `package.json` 的 `engines.node` 与 `engines.npm`（或所选包管理器的等效约束，并配合 `.nvmrc`、`packageManager` 字段）中显式声明受支持的 **Node.js LTS** 与包管理器范围；`packageManager` 只是声明，CI 须校验实际运行的包管理器版本与声明一致：pnpm/yarn 可启用 Corepack 按声明取用对应版本；npm 的 Corepack shim 默认不启用、`corepack enable` 对 npm 不起作用，npm 项目须靠 setup-node 等方式锁定 Node 版本（npm 随 Node 分发）并校验 `npm --version` 与声明一致，不得把 Corepack 当作 npm 的版本锁定手段。该范围还须落在项目核心工具链（构建器、测试运行器、Lint 与类型检查器）声明的 `engines` 真实交集内；
   - 禁止使用无主版本上限的宽泛范围（如 `>=20.0.0` 或 `>=24.15.0`），防止工具链不支持的运行时或未来破坏性主版本被默认放行；此禁令同样适用于 `engines.npm`（及等效包管理器约束），如 `"npm": ">=11.0.0"` 无上限不合格，应写成 `"npm": "^11.0.0"` 一类带主版本上限的范围。
2. **提交并维护单一权威锁文件**：
   - 每个独立安装的工程根目录必须且只能提交一份与所选包管理器匹配的权威锁文件（`package-lock.json`、`pnpm-lock.yaml`、`yarn.lock` 或 `bun.lock` 之一）；
   - 禁止在同一目录混存多种锁文件，禁止将锁文件加入 `.gitignore`。面向外部发布的纯库包同样提交锁文件供自身 CI 可复现验证，对外兼容范围由 `engines` 并集表达，不得以纯库为由不提交锁文件。
3. **通过干净安装命令保障可复现构建**：
   - CI/CD 流水线、发布构建以及跨机器复现环境必须使用严格遵循锁文件且不改写锁文件的干净安装命令（如 `npm ci`、`pnpm install --frozen-lockfile`、`yarn install --immutable`）；
   - 当 `package.json` 与锁文件不同步时，必须让安装步骤直接报错并修复，而不是在 CI 中静默重新解析依赖树。
4. **严禁使用 `--force` 或 `--legacy-peer-deps` 掩盖依赖冲突**：
   - 遇到 `ERESOLVE`、peerDependencies 版本不兼容或 Node 版本不匹配时，必须核对冲突包的真实版本矩阵，通过升级、降级、替换依赖或按独立子工程隔离来彻底解决；
   - **禁止在本地安装脚本、CI 配置、README、代理自动化命令中使用 `--force` 或 `--legacy-peer-deps` 强行绕过冲突，也禁止在 `.npmrc` 中写 `legacy-peer-deps=true`（或等效配置）静默开启**。

**先找安装边界。** 从实际 CI 工作目录向上查包管理器声明与工作区根。一个共享工作区通常由根锁文件管理。独立安装的样板可以各有自己的锁文件。看到多份锁文件先核对安装命令与归属，避免误删。

#### 原因与典型错误后果

前端工程工具链（TypeScript、ESLint、Stylelint、Vite、Vitest、框架编译器插件等）对 Node 运行时及 peerDependencies 存在严格契约约束：

- 无上限的 `engines.node` 会让开发者或 CI 镜像落入不受支持的非 LTS 版本，导致原生模块编译失败或运行期行为异常；
- 混存多份锁文件或在 CI 中执行 `npm install`，会导致不同时间、不同机器拉取到不同的传递依赖小版本，使原本通过的构建和测试突然在无源码改动的情况下崩溃；
- 用 `--force` 或 `--legacy-peer-deps` 压制依赖解析错误并不会消除真正的不兼容，反而会把问题推迟到运行期或构建期，引发重复打包两份框架实例、TypeScript 类型服务崩溃或静态规则插件静默失效。

#### 正例

下列片段分别展示清单和安装作业。完整项目还需定义 `verify` 脚本。本例是 npm 项目：`packageManager` 只是声明，Corepack 管不了 npm，流水线靠 setup-node 锁定 Node 24.24.0（自带 npm 11.21.3）并校验实际 `npm --version` 与声明一致；pnpm/yarn 项目则改为启用 Corepack 后校验对应包管理器版本。

```json
{
  "name": "order-console-web",
  "private": true,
  "type": "module",
  "packageManager": "npm@11.21.3",
  "engines": {
    "node": "^24.15.0",
    "npm": "^11.21.3"
  },
  "devDependencies": {
    "eslint": "10.17.0",
    "stylelint": "18.2.0",
    "typescript": "6.0.3",
    "vite": "8.4.3",
    "vitest": "5.1.2"
  }
}
```

```yaml
# .github/workflows/ci.yml（关键安装步骤：严格基于单一锁文件执行干净安装）
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: '24.24.0'
          cache: npm
      # npm 不走 Corepack（shim 默认不启用）：靠上面 setup-node 锁定的 Node 版本带出 npm，再校验实际版本
      - name: Verify actual npm version matches packageManager declaration
        run: test "$(npm --version)" = "11.21.3"
      - name: Clean install strictly from package-lock.json
        run: npm ci
      - name: Run full verification gate
        run: npm run verify
```

#### 反例

```json
{
  "name": "order-console-web",
  "private": true,
  "engines": {
    "node": ">=20.0.0"
  },
  "scripts": {
    "setup": "npm install --legacy-peer-deps",
    "ci:install": "npm install --force"
  }
}
```

```bash
# 违规：同一根目录同时提交 package-lock.json 与 pnpm-lock.yaml，且在 CI 中用 npm install 与 --legacy-peer-deps 绕过冲突
git ls-files "*lock*"
# package-lock.json
# pnpm-lock.yaml

npm install --legacy-peer-deps
```

上述反例同时违背了四项底线：`engines.node` 无主版本上限会放行不受支持的非 LTS 版本；混存双锁文件破坏依赖唯一事实源；`npm install` 在 CI 中允许漂移传递依赖；`--legacy-peer-deps` / `--force` 掩盖了真实的版本不兼容。

#### 例外与检查边界

- 公开发布的通用工具库或框架插件可在 `engines.node` 声明多个受支持 LTS 主版本的显式并集（如 `^22.22.0 || ^24.15.0`），但禁止开放无上限范围，且自身 CI 仍须以锁文件干净安装验证。
- 仓库内因历史原因独立隔离的遗留子工程可在其子目录保留独立的 `package.json` 与单一锁文件，但不得与根目录或其他包管理器锁文件混放。
- 使用 `--force` 或 `--legacy-peer-deps` 掩盖依赖不兼容**不设例外**。

在独立检出中将直接依赖改为锁中不满足的范围。npm 项目执行 `npm ci` 应非零退出且锁文件不变。用匹配清单作对照。该命令会重建依赖目录，避免对正在使用的工作区做破坏性试验。

- **静态检查切片（`static`，`partial`）**：`scripts/check-engines-lockfile.mjs` 查三件能机械判定的事——`engines.node` 已声明且不是无上限 `>=`、同目录恰好一份锁文件、`scripts` 里没有 `--force`/`--legacy-peer-deps`，并对仓根真跑；目录夹具在 `fixtures/lint/`（`.fixture` 后缀物化后运行）。检查器不判 LTS 身份与范围语义：`*`、`>=20.0.0 || >=22.0.0`、`>=20.0.0 <99`、`^18.0.0`（已 EOL）一类形态它都放行，`engines.npm` 上限与 `.npmrc`/CI/README 中的强装参数也不查，须按评审点人工核对。
- **人工审核边界（`manual`）**：依赖矩阵交集核算、CI 流水线脚本语义审查仍靠人工。
- 评审与交接时需核对 `package.json` 的 `engines.node` / `packageManager`、仓库版本控制中的锁文件清单、CI 工作流安装命令以及干净环境复跑 `npm ci`（或对应包管理器冻结锁文件安装命令）的实际日志。

#### 依据与边界

- OFFICIAL · Node.js · Releases（2026-12-27）。核对发布表中实际维护阶段和支持期限。 从 Node 27 起发布节奏调整，不能永久用奇偶性推断 LTS。
- OFFICIAL · npm CLI Documentation — npm ci（2026-12-27）。npm CLI 11 官方文档明确定义 npm ci 严格依据 package-lock.json 执行干净安装，不改写锁文件并在 package.json 与锁文件不一致时直接失败退出，是 CI 与团队环境可复现安装的官方机制。 npm ci 文档仅界定 npm 包管理器的干净安装命令行为（pnpm 对应 --frozen-lockfile、Yarn 对应 --immutable）；锁定受支持 Node LTS 交集范围以及禁止使用 --force 与 --legacy-peer-deps 掩盖依赖冲突属于凌霄版工程治理要求。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版工程环境强制治理条款：显式收敛 Node.js LTS 与包管理器兼容范围、保持单一权威锁文件并从根源解决 peerDependencies 冲突，可避免本地与 CI 解析出不同依赖树或运行时隐性崩溃。 本条约束依赖安装可复现性与版本矩阵一致性，不强迫下游业务项目统一使用某一款包管理器或单一固定 Node 主版本，但要求所选版本处于受支持 LTS 且与核心工具链存在真实交集。

#### 人工评审要点

- 核对 package.json 的 engines.node（及 .nvmrc / packageManager）限定在受支持的 Node.js LTS 主版本范围，未使用无上限的 >= 误放行不受支持的奇数或非 LTS 主版本
- 核对同一安装根目录仅提交一份权威锁文件（package-lock.json、pnpm-lock.yaml、yarn.lock 或 bun.lock 之一），不存在多套包管理器锁文件混存
- 核对 CI 配置与本地复现文档使用干净锁文件安装命令（如 npm ci、pnpm install --frozen-lockfile、yarn install --immutable），且严禁出现 --force 或 --legacy-peer-deps
- 核对 .npmrc 未写 legacy-peer-deps=true 一类静默开启强装的配置，engines.npm（及等效约束）带主版本上限，engines.node 范围不是 *、含 >= 的并集或已 EOL 主版本（检查器查不到这些形态）
- 核对包管理器版本锁定方式与所选工具匹配：pnpm/yarn 经 Corepack 按 packageManager 取用，npm 靠锁定 Node 版本并校验 npm --version，未误用 corepack enable 锁 npm
- 核对新增或升级依赖后同步提交锁文件变更，且在干净环境执行锁文件安装时零 peerDependencies 冲突告警或报错

---

<a id="fe-eng-002"></a>

### FE-ENG-002【推荐】明确构建编译目标、运行时能力与环境变量边界

- **English**: Separate build targets, runtime capabilities, and env boundaries
- **Summary**: Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline, and keep server secrets out of public client build env vars. Dependency evaluation is governed by FE-ENG-003.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / delivery；语言：typescript / javascript / css / any；浏览器说明：Baseline Widely Available（能力评估参考；语法编译目标不等于实机多浏览器验证）；场景：浏览器兼容基线声明、构建目标配置与运行时 Web API 降级策略；客户端公开构建变量与服务端敏感配置隔离；新增第三方前端依赖的必要性、许可证与供应链维护评审
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ENG-001`、`FE-ENG-003`、`FE-PERF-001`、`FE-SEC-002`

#### 正文规定

1. **严格区分构建编译目标、运行时能力与实测范围**：
   - **构建编译目标**（如 TypeScript `target`、Vite `build.target`、CSS 降级目标）仅控制源码语法降级，**通常不会自动为缺失的浏览器 Web API 或标准库新增方法注入运行时 polyfill**；
   - 选用浏览器运行时 API 与 CSS 特性时，参考 **Web Platform Baseline** 评估支持状态：优先采用 `Widely Available` 特性；对 `Newly Available` 或实验性能力必须显式实施运行时特性检测与渐进降级，或经评估引入受控 polyfill；
   - 严禁把“配置了 `chrome111` / `firefox114` / `safari16.4` 构建目标”宣称为“已在上述全部浏览器实机测试通过”。
2. **严守客户端公开环境变量与服务端凭据边界**：
   - 公开变量的下发时机按框架核对，别一概写成构建期内联：Vite `VITE_*` 和 Next.js `NEXT_PUBLIC_*` 在生产构建时替换进客户端资源；Nuxt 4 `runtimeConfig.public` 可在服务端运行时由 `NUXT_PUBLIC_*` 覆盖并随页面载荷公开，预渲染静态文件则在生成时固化；SvelteKit 3 用 `defineEnvVars` 声明 `public: true` 后从 `$app/env/public` 读取，`static: true` 构建时内联，默认动态变量运行时读取；**无论何时下发，只允许存放非敏感的公开配置**（如公开 API 根路径、公开站点标识、功能开关）；
   - 严禁将第三方私有 API Key、签名密钥、管理员 Token 或内部数据库连接信息通过客户端公开变量下发，亦不得在源码中硬编码默认密钥兜底；敏感调用必须由受控服务端或 BFF 代理完成。
3. **第三方依赖评估见主条 FE-ENG-003**：新增/升级依赖的必要性、许可、维护、安装脚本、传递依赖与包体评估统一按 FE-ENG-003 执行并留痕，本条不重复规定，避免两处维护漂移。

#### 原因与典型错误后果

- **混淆编译目标与运行时能力**：在源码里调用较新的 Web API（例如某些新型标准集合方法或实验性 DOM API），构建顺利通过但旧版支持浏览器运行期直接抛出 `TypeError`，导致核心页面白屏；
- **环境变量越界泄漏凭据**：开发者图省事给私密凭证加上 `VITE_` 或 `NEXT_PUBLIC_` 前缀后，密钥随 `assets/*.js` 公开发布到 CDN，任何用户打开开发者工具即可提取并滥用配额或入侵后端；
- **依赖无序膨胀与供应链风险**：为几行简单格式化或校验逻辑引入多年停更、许可不明或携带数十个深层传递依赖的包，会显著增大首屏 JS 体积、拖慢构建并扩大安全漏洞与合规风险面。

#### 正例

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

#### 反例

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

#### 例外与检查边界

- 仅在受控内网固定内核容器（如明确锁死版本号的内部桌面壳）中运行的应用，可根据实测固定内核版本使用对应运行时 API，但仍须在架构文档注明适用宿主限制。
- 面向公开客户端的敏感凭据隔离属于安全底线，不可因开发便捷性将服务端私钥注入前端公开环境变量。
- 纯构建期 Node 开发依赖不计入浏览器首屏包体，但仍须核查开源许可证、Node 兼容范围与供应链来源可靠性。

- **仅人工审核（`manual-only`）**：构建目标声明与实际运行时能力是否匹配、公开环境变量语义是否涉密以及第三方包维护健康度与许可证业务适配性，无法由通用语法 linter 自动判定。
- 建议结合 PR 依赖审查清单、构建产物敏感关键词检索以及浏览器真实运行测试共同把关。

#### 依据与边界

- OFFICIAL · web.dev — Web Platform Baseline（2026-12-27）。web.dev Web Platform Baseline 将跨核心浏览器引擎支持度划分为 Widely Available 与 Newly Available 等清晰状态，可作为判断 Web 平台特性可用性与渐进增强边界的客观参考。 Baseline 反映主流浏览器引擎的规范支持阶段，并不意味着打包工具的 build.target 会自动注入缺失的运行时 API polyfill，也不替代在目标真实设备与浏览器上的兼容验证。
- TOOL · Vite · Env Variables and Modes（2026-12-27）。Vite 官方文档说明，VITE_\* 环境变量会在构建时替换进客户端源码，只有公开值可以使用该前缀。 仅适用于 Vite 的 import.meta.env 注入机制；不能据此推断其他框架的配置下发时机。
- FRAMEWORK · Next.js · Environment Variables（2026-12-27）。Next.js 官方文档说明，NEXT_PUBLIC_\* 变量在 next build 时被内联到浏览器 JavaScript，未带该前缀的变量只在服务端可用。 仅适用于 Next.js App Router 的环境变量机制；运行时服务端配置仍须通过服务端代码按需下发。
- FRAMEWORK · Nuxt · Runtime Config（2026-12-27）。Nuxt 4 Runtime Config 将 runtimeConfig.public 作为客户端可见配置，并允许符合命名规则的 NUXT_PUBLIC_\* 环境变量在服务端运行时覆盖已声明值。 服务端运行时下发与预渲染静态文件不同；预渲染后客户端收到的公开值不能随静态文件部署环境自动改变。
- FRAMEWORK · SvelteKit · Environment Variables（2026-12-27）。SvelteKit 3 官方环境变量指南使用 @sveltejs/kit/env 的 defineEnvVars 显式声明变量，只有 public: true 的变量可通过 $app/env/public 读取；static: true 在构建时内联，默认动态变量在应用运行时读取。 适用于锁定的 SvelteKit 3.x（defineEnvVars、public: true 与 $app/env/public 已按 SvelteKit 3 官方环境变量指南核验；框架升级时须按新版本官方文档复核）；$env/static/public 与 $env/dynamic/public 在 SvelteKit 3 已弃用、在 SvelteKit 4 移除，不得作为 SvelteKit 3 的推荐路径。公开变量仍不得包含秘密。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版构建治理建议：严格区分语法编译目标、运行时 API 能力与实测范围，严禁向客户端公开环境变量注入服务端密钥。依赖引入评估的主条为 FE-ENG-003，本条只保留交叉引用。 本条属于【推荐】级工程实践；具体支持的浏览器清单、组织许可白名单与敏感配置扫描策略应结合项目安全合规基线执行。

#### 人工评审要点

- 核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill
- 核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策
- 核对带客户端暴露前缀的环境变量（Vite 的 VITE_*、Next.js 的 NEXT_PUBLIC_*、Nuxt 的 NUXT_PUBLIC_*、SvelteKit 经 `defineEnvVars` 声明 `public: true` 的变量）仅包含可公开配置，不含密钥、私密令牌、数据库地址或内部签名凭据
- 核对新增第三方依赖已按主条 FE-ENG-003 完成评估留痕（本条不重复核查其细项）

---

<a id="fe-eng-003"></a>

### FE-ENG-003【推荐】按实际安装边界评估依赖和升级

- **English**: Evaluate dependencies at their installation boundary
- **Summary**: Compare the existing solution, support window, peer constraints, licensing and rollback before changing a lockfile.
- **适用作用域**：宿主：node；阶段：authoring / build / test / delivery；语言：any；场景：新引入日期库、UI 套件、构建插件或升级框架
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ENG-001`、`FE-ENG-002`、`FE-SEC-006`、`FE-ARCH-001`

#### 正文规定

写出要解决的缺口，先试现有平台能力、共享工具和已装包。比较候选的官方来源、维护和安全公告、运行时与同伴依赖、安装脚本、传递依赖、增量包体及许可义务。区分仅用于构建的工具和随产物交付的代码、图标与字体。

升级时定位锁文件归属，检查直接和传递变动。把必需的配套升级放在一起，隔开无关格式化。保存可恢复的已知可用组合，按变更说明验证实际入口和产物。遇到许可或支持范围不清，列明待核项再决定能否分发。

#### 原因与典型错误后果

开发机沿用旧依赖可能掩盖干净安装的冲突。一个只用来格式化日期的包也可能带入多套语言资源，改变时区处理并增加分发义务。

#### 正例

```text
依赖评估记录（可填写模板，新增/升级时逐项留痕；「试验」行仅在实际试过候选时填，决定保留现有依赖且未试验时写明未试验，不要照填对照通过）
需求与缺口：已有金额栏按语言显示币种；现有格式化器缺离线汇率
候选与来源：<包名@版本 / 官方仓库>；替代方案：复用现有格式化器
许可：<许可证>，传递依赖许可 <清单>，随产物分发义务 <结论>
维护与安全：最近发布 <日期>，安全公告响应 <记录>，安装脚本 <有/无及内容>
影响：传递依赖新增 <n> 个，增量包体 <KB>，同伴依赖 <范围>，锁文件 diff <链接>
试验（仅引入/升级分支填）：零值、负数、不同小数位对照通过；干净安装零冲突
决定：保留现有依赖。若新增离线汇率需求，单独评估数据来源和许可
退出：撤回方式与可恢复的已知可用组合 <说明>
```

#### 反例

```text
需求：金额栏补币种
操作：引入整套 UI 库，顺带升级框架，重新解析所有子项目锁
依据：本机能打开首页
```

#### 例外与检查边界

独立工具实验可先在隔离环境比较候选。进入正式依赖树前仍需核对来源、支持与许可。

从空安装目录按目标锁安装，核对新增包、同伴依赖和静态资源，再用同一组边界数据对照开发与生产构建。模拟撤回后重跑入口。

本仓锁对账只能验证仓内清单，项目取舍、维护状态和许可需单独审查。

#### 依据与边界

- OFFICIAL · Node.js · Releases（2026-12-27）。Node 的生产支持周期应按发布表核对。 不按版本奇偶推断所有未来发布的维护期限。
- OFFICIAL · npm CLI Documentation — npm ci（2026-12-27）。npm ci 根据现有清单与锁安装。 安装成功不能证明运行兼容或分发许可。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。本条为依赖治理主条（FE-ENG-002 只保留引用）：新增依赖前核对维护和退出成本，在实际消费者验证升级。许可、安装脚本、维护状态等要求为 LX 工程决策，来源登记尚无许可/供应链类条目，补登记前不得冒充外部规范。 独立工具实验可先在隔离环境比较候选。

#### 人工评审要点

- 核对必要性：现有平台能力/已装包为何不够，候选的官方来源与可替代性
- 核对许可与分发：许可证类型、传递依赖许可、随产物交付的代码/图标/字体义务
- 核对维护与安全：维护活跃度、安全公告响应、安装脚本、运行时与同伴依赖
- 核对影响与退出：传递依赖深度、增量包体、锁文件 diff 逐项解释、可恢复的已知可用组合

---

<a id="fe-eng-004"></a>

### FE-ENG-004【强制】从最终部署清单核对环境值和源码映射

- **English**: Verify public configuration and source maps at delivery
- **Summary**: Build with explicit modes, parse public settings and inspect served files as well as source map references.
- **适用作用域**：宿主：node；阶段：authoring / build / test / delivery；语言：any；场景：多环境构建、同包推广与错误监控符号化
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ENG-002`、`FE-SEC-002`、`FE-GATE-003`

#### 正文规定

记录执行命令、模式、变量来自构建还是运行环境及其消费者。解析布尔、数字与枚举，必需值缺失或非法时明确失败。切换服务器环境不会改写已经内联的客户端常量。同包跨环境部署时检查运行时公开配置的加载顺序、缓存和版本。

按分发策略分别列出页面、分块、静态资源和 Source Map。私有映射与实际构建标识对应，留在受控符号化通道，核对公开清单、旧缓存及直接访问结果。禁止以删掉引用注释作为保密依据；另核对映射的 `sourcesContent` 是否夹带未获准分发的源码原文。

#### 原因与典型错误后果

字符串 `false` 在条件判断中为真。测试环境看似关闭的支付入口，可能在生产包中意外启用。隐藏引用的映射文件也可能随整目录复制而公开。

#### 正例

```ts
// 本例开关为必需项：缺失或非法即失败。可选开关应另给显式默认值分支，不得共用此函数静默兜底。
function parseFeature(value: string | undefined): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error('Invalid public feature setting');
}
// 发布作业另核公开目录与受控映射清单
```

#### 反例

```ts
const enabled = Boolean('false');
// 已设置 sourcemap: 'hidden'，直接把整个输出目录作为公开资源
```

#### 例外与检查边界

公开源码项目可以明确允许发布映射。即使源码开放，也要复查是否夹带私有路径、配置或未获准分发的源码。

用缺值、拼写错误和显式 false 构建对照，检查实际入口。以隔离静态站点按清单提供文件，核对私有映射未下发，同时用匹配构建还原一条测试堆栈。

需要目标流水线与静态托管的实物，类型检查不能验证 CDN 或映射访问权限。

#### 依据与边界

- TOOL · Vite · Env Variables and Modes（2026-12-27）。Vite 暴露的用户环境值是字符串，模式与 NODE_ENV 分开。 其他构建器和服务端运行时按各自注入机制核对。
- TOOL · Vite · Build Options（2026-12-27）。hidden 会生成映射但省略产物中的映射注释。 是否公开映射取决于发布清单、缓存与访问策略。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。显式验证必要配置，区分构建时固化与运行时注入，按分发策略核对实物。 公开源码项目可以明确允许发布映射。

#### 人工评审要点

- 逐项核对公开清单与私有映射清单是否按分发策略分开
- 核对私有映射与实际构建标识的对应关系
- 核对旧缓存与直接访问私有映射的结果
- 核对 sourcesContent 是否夹带未获准分发的源码

---

## 第 17 章 工程架构、模块边界与大型项目治理

<a id="fe-arch-001"></a>

### FE-ARCH-001【推荐】明确领域模块边界、单向依赖与稳定公共导出入口

- **English**: Define domain module boundaries, unidirectional dependencies, and stable public exports
- **Summary**: Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build；语言：typescript / javascript（ES2022+ / TypeScript 6.0）；场景：中大型前端应用的目录分层与业务领域模块组织；共享基础包与业务特性模块的公共导出契约治理
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-002`、`FE-ARCH-002`、`FE-GEN-002`

#### 正文规定

1. **按职责划清分层与领域边界，维持单向依赖**：
   - 前端工程应清晰区分**应用装配层**（路由入口、布局编排）、**业务领域模块**（围绕业务能力高内聚组织的状态、接口契约与视图）以及**共享基础层**（设计变量、基础 UI 组件、通用契约与纯工具函数）；
   - 依赖方向严格保持单向（装配层 -> 领域层 -> 共享基础层），禁止共享基础层反向依赖具体业务领域，并避免同级业务领域之间形成网状互相引用。
2. **通过收窄的公共导出入口暴露稳定契约**：
   - 每个业务领域模块或内部共享包应提供清晰的公共入口（如受控的 `index.ts` 或 `package.json` 的 `exports` 映射），仅显式具名导出对外承诺稳定的组件、函数与类型；
   - 模块内部实现文件（如 `internal/`、状态细节、私有格式化辅助函数）属于非公开契约，允许作者在不破坏外部调用方的前提下自由重构。
3. **禁止跨模块深层内部路径耦合**：
   - 外部模块消费目标能力时，必须且只能从目标模块的公共导出入口导入，**禁止通过深层相对路径穿透访问对方内部目录**（例如 `../../../orders/internal/price-cache.js`）。
4. **禁止循环依赖并控制桶文件副作用**：
   - 严禁模块间形成运行期 `A -> B -> A` 循环导入；纯类型循环（双向均为 `import type`、编译后无运行期边）可豁免，但须在评审中标明且不得混入值导入，任一方向出现值导入即按运行期循环处理。当多个领域模块需要共享接口类型或校验逻辑时，应将共享契约下沉至共同依赖的基础契约模块；
   - 公共导出入口优先使用显式具名导出（`export { ... }` / `export type { ... }`），避免将含顶层副作用的模块或整套重型依赖无差别 `export *` 塞入巨型单一桶文件；`export *` 是否破坏 Tree-Shaking 取决于模块副作用声明与打包器处理，不得一概断言，须以产物分析为准，拖慢热更新与暴露内部 API 的风险则始终存在。

#### 原因与典型错误后果

- **深层内部路径耦合**：一旦多个业务页面直接引用了某模块内部未承诺稳定的私有文件，后续任何目录调整、内部状态重构或文件重命名都会演变为波及全仓的破坏性变更；
- **循环依赖隐患**：在 ESM 实时绑定与打包器模块求值顺序下，循环引用极易触发运行期 `ReferenceError: Cannot access '...' before initialization`、测试加载行为与生产产物不一致，以及难以排查的模块初始化竞态；
- **巨型无边界导出**：随意 `export *` 会把内部草稿函数暴露成事实上的公共 API，并在导入单一工具函数时把整棵无关子树打入首屏产物。

#### 正例

```ts
// 1. 底层共享契约：src/shared/contracts/money.ts（无上层业务依赖），
//    经共享契约的公共入口 src/shared/contracts/index.ts 显式导出，消费方不直引 money.ts
export interface MoneyAmount {
  readonly currency: 'CNY' | 'USD';
  readonly minorUnits: number;
}
// src/shared/contracts/index.ts：export type { MoneyAmount } from './money.js';

// 2. 订单领域公共入口：src/modules/orders/index.ts（显式具名导出稳定契约，隐藏 internal/）
export { calculateOrderSummary } from './internal/summary.js';
export type { OrderDraft, OrderSummary } from './internal/types.js';

// 3. 结账领域消费方：src/modules/checkout/checkout-service.ts（仅通过公共入口与共享契约单向依赖）
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';
import type { MoneyAmount } from '../../shared/contracts/index.js';

export function buildPayableAmount(draft: OrderDraft): MoneyAmount {
  const summary = calculateOrderSummary(draft);
  return summary.total;
}
```

#### 反例

```ts
// 以下反例文件为 src/modules/checkout/checkout-service.ts
// 违规 1：结账模块穿透至订单模块私有内部文件，直接耦合未承诺稳定的缓存实现
import { __rawOrderCache } from '../orders/internal/order-cache.js';
// 违规 2：形成循环依赖——orders/internal/summary.ts 中另有
//   import { buildPayableAmount } from '../../checkout/checkout-service.js';
// 与本文件的导入构成 orders <-> checkout 双向边（此处只展示本文件一侧）
import { formatCheckoutBanner } from '../checkout/checkout-service.js';

export function inspectOrderTotal(orderId: string): string {
  const cached = __rawOrderCache.get(orderId);
  return formatCheckoutBanner(cached?.amount ?? 0);
}
```

上述反例将外部调用方绑定在 `__rawOrderCache` 这一内部实现细节上，同时造成 `orders <-> checkout` 双向循环引用，任何一方重构都会导致连锁破坏或初始化顺序异常。

#### 例外与检查边界

- 极小型单页工具或教学演示工程（文件数极少且无多业务域划分）无需为了形式化分层硬拆多层目录，但仍应避免循环依赖与隐式全局耦合。
- 存量大型前端系统治理阶段，允许通过带 `@deprecated` 注释的临时兼容转发出口分阶段消除深层导入，并明确清理期限。
- 同模块单元测试可按需导入本模块内部纯函数做白盒边界测试，但不应让业务代码复用该内部路径。

- **仅人工审核（`manual-only`）**：本手册主仓库当前不内置架构边界插件，模块职责划分与依赖方向需在代码评审和架构设计评审中人工核查。
- 大型前端业务项目可在此基础上按需配置 `package.json#exports` 封装内部路径，或在工程中额外引入依赖边界静态检查工具（如 ESLint import 边界规则或依赖图检测脚本）自动化兜底。

#### 依据与边界

- INDUSTRY · Google TypeScript Style Guide（2026-12-27）。Google TypeScript Style Guide 仅作风格参考（收窄导出面、明确公共 API 边界）；领域分层与禁止深层导入的治理口径为 LX 决策，该来源不直接支撑分层禁令。 Google TypeScript Style Guide 属于企业工程风格指南（INDUSTRY），绝不冒充 ECMAScript 或 TypeScript 语言标准；领域分层约束与禁止跨模块深层内部耦合的具体治理口径由凌霄版工程实践确立。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版前端架构治理建议：以清晰的领域归属、单向分层依赖与受控公共导出入口隔离内部实现细节，防止跨模块深层相对路径穿透与运行期循环依赖蔓延。 本条为【推荐】级架构原则，不强制规定单一固定目录命名模板（如强制叫 features 或 domains），团队可按框架生态选择贴合的分层命名，只要边界清晰且依赖方向可核查。

#### 人工评审要点

- 核对跨领域模块的 import 路径仅指向目标模块的稳定公共入口（如模块 index 导出或 package.json 的 exports 子路径），未穿透访问对方 internal/、private/ 或深层内部文件
- 核对依赖方向保持单向（应用装配层 -> 业务领域层 -> 共享基础/契约层），共享基础层不存在反向导入特定业务领域代码的情况
- 核对模块之间不存在运行期循环引用（A -> B -> A）；纯 import type 双向循环须标明且无值导入混入，共享数据模型与常量已下沉至独立的公共契约模块
- 核对公共入口优先采用显式具名导出且无意外顶层副作用，避免无节制 export * 暴露内部辅助实现或破坏 Tree-Shaking

---

<a id="fe-arch-002"></a>

### FE-ARCH-002【参考】按真实依赖与复用边界选择仓型隔离策略并优先渐进演进

- **English**: Choose repository isolation topology by real dependency boundaries and prefer incremental evolution
- **Summary**: Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites.
- **适用作用域**：宿主：node / universal；阶段：authoring / build / delivery；语言：any；场景：单应用向多应用或共享组件库演进时的仓库拓扑选型；存在框架主版本或工具链冲突的存量前端项目渐进迁移
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ARCH-001`、`FE-ENG-001`

#### 正文规定

1. **按真实复用与发布边界选择最轻量的仓型拓扑**：
   - **单一独立工程**：单个业务应用且无对外发包或多端复用需求时，优先使用单根 `package.json` 配合清晰的内部模块分层（见 `FE-ARCH-001`），避免过早引入多层包编排；
   - **Workspace（Monorepo）**：当多个前端应用共享同一套设计系统、接口契约或基础工具库，且需要原子化跨包修改、统一工具链版本与联调验收时，优先使用包管理器原生 Workspace 能力统一管理；
   - **独立子工程隔离**：当同一仓库内并存框架主版本冲突、TypeScript 或编译器插件 peer 范围互斥、或生命周期截然不同的子系统（如新版应用与待下线遗留后台）时，建议通过独立目录、独立 `package.json` 与独立权威锁文件隔离安装与构建，避免把冲突依赖硬塞进同一根依赖树（本条为参考级，强装参数禁令见 FE-ENG-001）。
2. **存量架构改造优先渐进演进而非盲目重写**：
   - 面对高业务复杂度或持续迭代的存量前端项目，优先按路由入口、业务垂直切片或独立组件边界实施渐进替换（绞杀者模式），保证每个阶段都有真实可运行产物、自动化回归基线与明确回滚路径；
   - 在未盘清隐性业务规则与等价验收用例前，建议避免冻结业务需求数月的大爆炸式整体重写。
3. **沉淀清晰的架构决策边界**：
   - 仓型调整或引入独立隔离目录时，应在架构文档中注明各子工程的职责归属、各自验证命令、共享契约方式以及临时隔离目录的最终退出条件。

目录重组与行为改变建议分开评审；筛选条件从路由到请求再到列表的状态归属试拆见 FE-ARCH-003，不在本条重复。

#### 原因与典型错误后果

- **盲目跟风 Monorepo**：在只有单一 Web 应用的阶段就拆分大量“为了拆而拆”的内部包并引入重型任务编排器，会造成配置重复、构建链路冗长、IDE 类型跳转延迟与新人上手成本陡增；
- **忽视真实依赖冲突**：把依赖 React/Vue/Angular 不同大版本或互斥 TypeScript 版本的子项目强行合并至单一根 `package.json`，往往迫使团队使用 `--legacy-peer-deps`、降级检查或关掉严格类型校验，引发难以定位的运行期故障；
- **无基线推倒重写**：旧系统里沉淀了大量边缘业务判断和历史兼容逻辑，脱离渐进交付的大规模重写常在漫长开发周期中与持续变化的新需求脱节，最终难以切换或上线后爆发大面积回归。

#### 正例

各 workspace 应自带 `verify` 脚本，缺失时根验证应失败（不用 `--if-present` 静默跳过，与 FE-GATE-002 防假绿一致；本条为参考级，防假绿的强制要求见 FE-GATE-002）；遗留子工程的 `npm ci` 重装与验证拆开执行，重装成本与破坏性（重建依赖目录）单独安排，不在每次验证时重装。

```json
{
  "name": "commerce-platform-root",
  "private": true,
  "engines": {
    "node": "^24.15.0"
  },
  "workspaces": [
    "packages/contracts",
    "packages/ui-tokens",
    "apps/storefront",
    "apps/merchant-portal"
  ],
  "scripts": {
    "verify:workspace": "npm run verify --workspaces",
    "verify:legacy": "npm --prefix legacy-admin run verify"
  }
}
```

```text
# 渐进演进目录边界示例：
# - packages/* 与 apps/* 共享统一工具链与 Workspace 锁文件，承载稳定公共契约与新业务应用
# - legacy-admin/ 因依赖互斥的旧版框架，以独立目录与独立锁文件隔离，按路由切片逐步迁入 apps/merchant-portal，不混用依赖树
commerce-platform/
  package.json
  package-lock.json
  packages/
    contracts/
    ui-tokens/
  apps/
    storefront/
    merchant-portal/
  legacy-admin/          # 独立隔离，不纳入根 workspaces，迁移完成后整目录退场
    package.json
    package-lock.json
```

#### 反例

```json
{
  "name": "single-landing-page-overengineered",
  "private": true,
  "workspaces": [
    "packages/button-color",
    "packages/date-format-one-liner",
    "packages/header-title",
    "apps/legacy-v1-conflicting-ts",
    "apps/modern-v2-latest-ts"
  ],
  "scripts": {
    "install:fix": "npm install --legacy-peer-deps",
    "rewrite:all": "echo 'Freeze features for 6 months and rewrite everything from scratch'"
  }
}
```

上述反例一方面把单个简单站点的零碎函数过度拆成无复用价值的微小包，另一方面又将 TypeScript 与框架版本互斥的新旧系统硬塞进同一个 Workspace，只能靠 `--legacy-peer-deps` 强行安装，并试图在缺乏渐进切换机制的情况下整体推倒重写。

#### 例外与检查边界

- 本条为**【参考】**级实践指南，具体仓型取决于团队人数、跨应用复用频率、CI 构建资源与安全权限隔离要求。
- 若团队已有成熟的多仓发包与自动化版本升级流程，且跨团队独立授权是首要诉求，无需强行合并为单仓 Monorepo。

按仓型验收：在干净检出（无 `node_modules`）中逐个子工程按各自锁文件干净安装并跑各自 `verify`，确认共享 workspace 只用根锁文件、独立子工程不依赖根目录的依赖树。再做负向验证：临时改名或删掉某个 workspace 的 `verify` 脚本，根 `verify:workspace` 应明确失败而不是静默跳过；遗留子工程的验证命令单独跑通，迁移退场条件在架构文档中有记录。

- **仅人工审核（`manual-only`）**：仓库拓扑合理性与迁移路径可行性无法通过静态代码检查器判断，应在架构评审（RFC/ADR）中结合依赖版本矩阵、构建耗时与回滚预案共同评估。

#### 依据与边界

- OFFICIAL · npm CLI Documentation — npm ci（2026-12-27）。npm CLI 关于 npm ci 与锁文件严格一致性的机制表明，共享同一依赖树的工程要求锁文件与依赖图高度自洽；当多工程存在无法调和的主版本冲突时，应以独立安装边界隔离而非使用强装参数硬合。 npm 文档仅定义锁文件与干净安装行为，不规定项目必须采用单包、Workspace 或多仓；仓库拓扑权衡与渐进迁移策略属于凌霄版参考级架构建议。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。本条定级为【参考】，旨在帮助团队按真实复用边界、发布节奏与依赖冲突成本选择最简单有效的仓型结构，并优先采用可验证、可回滚的渐进演进替代高风险推倒重写。 本条属于场景化架构权衡参考，不得默认配置为阻断型 CI 门禁；团队须结合组织权限、发布平台与项目生命周期自主裁决。

#### 人工评审要点

- 核对引入 Workspace / Monorepo 编排前是否确实存在多应用高频复用共享包的诉求，避免为单一前端应用过早叠加多层构造成本
- 核对存在不可调和的框架大版本、TypeScript 主版本或构建工具冲突的子工程是否采用独立目录与独立锁文件隔离，未通过强装参数或关闭类型检查硬合依赖树
- 核对存量系统升级或架构改造方案是否拆分为可独立交付、可等价验证且支持回滚的渐进切片，而非无验证基线的长周期整体重写

---

<a id="fe-arch-003"></a>

### FE-ARCH-003【推荐】把地址、请求和页面状态的裁决分开

- **English**: Assign route, request and view decisions once
- **Summary**: Give route parsing, response validation and visible state transitions explicit owners across navigation and refresh.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring；语言：any；场景：列表与详情联动、可分享筛选、跨入口返回恢复
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ARCH-001`、`FE-CMP-001`、`FE-API-003`、`FE-ASYNC-001`

#### 正文规定

先回答三个问题。刷新后哪些信息要保留，服务端接受哪些参数，当前结果还能否显示。路由入口解析可分享条件，领域查询把它们转为接口参数并验证响应，页面状态决定结果归属和恢复方式。视图展示状态并发出意图。

用户主动换条件时可以重置页码。处理历史回退时按目标地址恢复，不得再触发一次重置写回。敏感草稿不要进入 URL。小页面可以用同一文件中的函数完成这些职责。

#### 原因与典型错误后果

监视器和请求层各自改页码，点后退就会立刻被推回第一页。把错误统一转为空数组，视图就无法区分无数据和失败。

#### 正例

流程文本为设计示意、非可运行代码；地址解析函数由项目实现，旧请求失效机制按 FE-ASYNC-001 的代次守卫。

```text
从第 4 页主动改筛选 → 一次写入新条件与第 1 页 → 按新地址查询
浏览器后退 → 解析原条件与第 4 页 → 只读恢复，旧请求失效
直接打开同一地址 → 使用同一解析函数和权限检查
```

#### 反例

```text
路由变化 → 页面重置页码 → 监听器重新写路由
请求封装 catch 后返回 [] → 组件显示“没有订单”
```

#### 例外与检查边界

短暂的未提交搜索词可以只留在组件。全局导航与局部标签各有独立历史时要说明返回键作用范围。

对同一深链比较首次打开、刷新、从详情返回和连续前进后退。检查地址、请求参数、结果归属和历史长度，另测权限变化。

本仓没有通用路由分层检查器，架构取舍要结合入口与导航记录判断。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。按动作明确状态归属，使直接打开、导航和浏览器历史遵循同一解释。本条为纯 LX 决策，来源登记尚无 History/URL 规范条目，补登记前不得冒充平台规范。 短暂的未提交搜索词可以只留在组件。

#### 人工评审要点

- 画出地址/请求/页面状态各自的裁决方
- 复测直接打开与刷新后状态一致
- 复测后退恢复不触发重置写回
- 复测旧请求失效、不覆盖当前结果

---

<a id="fe-arch-004"></a>

### FE-ARCH-004【推荐】以消费者行为约束设计系统的变更

- **English**: Review design-system changes through consumers
- **Summary**: Trace shared component behavior across consumers, including focus, theming and failure recovery, before rolling out a change.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring；语言：any；场景：合并重复弹窗、修改公共组件默认值或替换语义色
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CMP-002`、`FE-CSS-003`、`FE-A11Y-001`、`FE-TEST-003`

#### 正文规定

从真实调用方列出输入、事件时机、插槽约束、受控状态、可访问名称、焦点恢复和主题变量。只抽取稳定的共同语义，把订单审批、会员冻结等领域决定留给调用者。避免按页面名堆布尔开关。

修改默认行为前全量盘点调用方（显式传参与依赖默认值的都要列出，抽样不能替代盘点）；行为验证时选一个常规和一个异常入口做对照，再按影响覆盖余下调用方。发生破坏性变化时明确切换范围、撤回办法与旧入口退出条件。

#### 原因与典型错误后果

在桌面弹窗里恢复到触发器看似合理。批量删除会移除触发器，抽屉套弹窗还可能让焦点落到被遮挡的背景。

#### 正例

```text
消费者契约清单（变更前逐项填写）
组件：确认框；负责打开、关闭、键盘与还焦（APG Dialog 模式）
输入/事件：open、onConfirm、onCancel 的时机与载荷；插槽约束
状态语义：受控/非受控、可访问名称、主题变量作用域
消费者：订单页（提交动作与失败信息）、列表页（删除后原按钮消失时
  提供下一行或列表标题作为还焦落点）、抽屉内嵌套入口
默认行为变更：全量调用方名单（含依赖默认值的）+ 常规/异常对照验证
撤回：切换范围、旧入口退出条件
```

#### 反例

```text
通用确认框内读取订单路由并调用审批接口
每新增业务再加一个 isXxxPage 参数
所有关闭路径都聚焦页面第一个按钮
```

#### 例外与检查边界

单一业务入口优先局部实现。只有多个消费者共享可说明的行为契约或明确需要统一维护时才上移。

对比名单中的默认、显式与嵌套用法，检查拒绝、取消、成功移除及二次打开。换主题、拉长译文，核对无关页面未被全局选择器改变。

组件快照不能证明各入口的焦点、权限与恢复，需结合消费者走查。

#### 依据与边界

- OFFICIAL · W3C WAI-ARIA APG — Dialog (Modal) Pattern（2026-12-27）。APG Dialog 模式规定模态弹窗的键盘交互、焦点进入与还焦等消费者可见行为，支撑焦点恢复类契约。 只支撑弹窗类契约，嵌套弹窗与触发器被移除时的落点仍由消费者约定。
- STANDARD · WHATWG HTML Living Standard — The dialog element（2026-12-27）。原生 dialog/showModal 的聚焦与关闭行为是弹窗契约的平台基础。 平台行为不决定业务关闭路径与还焦落点。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。公共契约包含键盘、焦点、状态语义与样式作用域，按消费入口分步验证。 单一业务入口优先局部实现。

#### 人工评审要点

- 全量盘点消费者，含依赖默认值的调用方
- 对照常规与异常入口验证焦点落点与还焦
- 验证可访问名称与状态语义在各入口一致

---
