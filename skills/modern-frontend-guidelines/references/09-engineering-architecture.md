<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 16-17 前端工程环境、依赖治理与大型项目架构

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **4** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-ENG-001` | 【强制】 | 16 | 锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装 | 人工评审 |
| `FE-ENG-002` | 【推荐】 | 16 | 明确构建编译目标、运行时能力与环境变量边界并审慎引入第三方依赖 | 人工评审 |
| `FE-ARCH-001` | 【推荐】 | 17 | 明确领域模块边界、单向依赖与稳定公共导出入口 | 人工评审 |
| `FE-ARCH-002` | 【参考】 | 17 | 按真实依赖与复用边界选择仓型隔离策略并优先渐进演进 | 人工评审 |

## 第 16 章 Node.js 前端工程环境、包管理、构建与依赖治理

### FE-ENG-001【强制】锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装

- **English**: Pin supported Node LTS and package manager ranges with a single lockfile for reproducible installs
- **Summary**: Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, and forbid --force or --legacy-peer-deps to mask incompatibilities.
- **适用作用域**：宿主：node / universal；阶段：build / test / delivery；语言：any；场景：前端工程初始化、依赖升级与跨成员开发环境对齐；CI/CD 流水线干净安装与可复现构建交付
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ENG-002`、`FE-GATE-002`

#### 正文规定

1. **锁定受支持的 Node.js LTS 与包管理器兼容范围**：
   - 必须在 `package.json` 的 `engines.node`（并可配合 `.nvmrc`、`packageManager` 字段）中显式声明受支持的 **Node.js LTS** 范围，且该范围须落在项目核心工具链（构建器、测试运行器、Lint 与类型检查器）声明的 `engines` 真实交集内；
   - 禁止使用无主版本上限的宽泛范围（如 `>=20.0.0` 或 `>=24.15.0`），防止工具链不支持的奇数非 LTS 主版本或未来破坏性主版本被默认放行。
2. **提交并维护单一权威锁文件**：
   - 每个独立安装的工程根目录必须且只能提交一份与所选包管理器匹配的权威锁文件（`package-lock.json`、`pnpm-lock.yaml`、`yarn.lock` 或 `bun.lock` 之一）；
   - 禁止在同一目录混存多种锁文件，禁止将锁文件加入 `.gitignore`（面向外部发布且不承载应用构建的纯库包仅在遵循特定策略时另行评估）。
3. **通过干净安装命令保障可复现构建**：
   - CI/CD 流水线、发布构建以及跨机器复现环境必须使用严格遵循锁文件且不改写锁文件的干净安装命令（如 `npm ci`、`pnpm install --frozen-lockfile`、`yarn install --immutable`）；
   - 当 `package.json` 与锁文件不同步时，必须让安装步骤直接报错并修复，而不是在 CI 中静默重新解析依赖树。
4. **严禁使用 `--force` 或 `--legacy-peer-deps` 掩盖依赖冲突**：
   - 遇到 `ERESOLVE`、peerDependencies 版本不兼容或 Node 版本不匹配时，必须核对冲突包的真实版本矩阵，通过升级、降级、替换依赖或按独立子工程隔离来彻底解决；
   - **禁止在本地安装脚本、CI 配置、README 或代理自动化命令中使用 `--force` 或 `--legacy-peer-deps` 强行绕过冲突**。

**先找安装边界。** 从实际 CI 工作目录向上查包管理器声明与工作区根。一个共享工作区通常由根锁文件管理。独立安装的样板可以各有自己的锁文件。看到多份锁文件先核对安装命令与归属，避免误删。

#### 正例

```json
{
  "name": "order-console-web",
  "private": true,
  "type": "module",
  "packageManager": "npm@11.21.3",
  "engines": {
    "node": "^24.15.0"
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
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24.24.0'
          cache: npm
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

- **仅人工审核（`manual-only`）**：本条涉及依赖矩阵交集核算、仓库根目录锁文件唯一性以及 CI 流水线脚本语义审查，当前不通过前端静态 linter 自动判定。
- 评审与交接时需核对 `package.json` 的 `engines.node` / `packageManager`、仓库版本控制中的锁文件清单、CI 工作流安装命令以及干净环境复跑 `npm ci`（或对应包管理器冻结锁文件安装命令）的实际日志。

#### 人工评审要点

- 核对 package.json 的 engines.node（及 .nvmrc / packageManager）限定在受支持的 Node.js LTS 主版本范围，未使用无上限的 >= 误放行不受支持的奇数或非 LTS 主版本
- 核对同一安装根目录仅提交一份权威锁文件（package-lock.json、pnpm-lock.yaml、yarn.lock 或 bun.lock 之一），不存在多套包管理器锁文件混存
- 核对 CI 配置与本地复现文档使用干净锁文件安装命令（如 npm ci、pnpm install --frozen-lockfile、yarn install --immutable），且严禁出现 --force 或 --legacy-peer-deps
- 核对新增或升级依赖后同步提交锁文件变更，且在干净环境执行锁文件安装时零 peerDependencies 冲突告警或报错

---

### FE-ENG-002【推荐】明确构建编译目标、运行时能力与环境变量边界并审慎引入第三方依赖

- **English**: Separate build targets, runtime capabilities, and env boundaries while governing third-party dependencies
- **Summary**: Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline, keep server secrets out of public client build env vars, and evaluate necessity, license, and maintenance health before adding dependencies.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / delivery；语言：typescript / javascript / css / any；浏览器说明：Baseline Widely Available（能力评估参考；语法编译目标不等于实机多浏览器验证）；场景：浏览器兼容基线声明、构建目标配置与运行时 Web API 降级策略；客户端公开构建变量与服务端敏感配置隔离；新增第三方前端依赖的必要性、许可证与供应链维护评审
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ENG-001`、`FE-PERF-001`、`FE-SEC-002`

#### 正文规定

1. **严格区分构建编译目标、运行时能力与实测范围**：
   - **构建编译目标**（如 TypeScript `target`、Vite `build.target`、CSS 降级目标）仅控制源码语法降级，**通常不会自动为缺失的浏览器 Web API 或标准库新增方法注入运行时 polyfill**；
   - 选用浏览器运行时 API 与 CSS 特性时，参考 **Web Platform Baseline** 评估支持状态：优先采用 `Widely Available` 特性；对 `Newly Available` 或实验性能力必须显式实施运行时特性检测与渐进降级，或经评估引入受控 polyfill；
   - 严禁把“配置了 `chrome111` / `firefox114` / `safari16.4` 构建目标”宣称为“已在上述全部浏览器实机测试通过”。
2. **严守客户端公开环境变量与服务端凭据边界**：
   - 凡经由前端构建器暴露给浏览器的公开前缀环境变量（如 `VITE_*`、`NEXT_PUBLIC_*`、`NUXT_PUBLIC_*`、`PUBLIC_*`）都会在构建期被明文内联至静态资源，**只允许存放非敏感的公开配置**（如公开 API 根路径、公开站点标识、功能开关）；
   - 严禁将第三方私有 API Key、签名密钥、管理员 Token 或内部数据库连接信息通过客户端公开变量下发，亦不得在源码中硬编码默认密钥兜底；敏感调用必须由受控服务端或 BFF 代理完成。
3. **审慎引入并持续治理第三方依赖**：
   - 新增第三方 npm 包前，优先核实原生 Web/ES 标准能力或项目既有模块是否已能简洁满足需求；
   - 确需引入时，必须核查四项要素并在变更说明中留痕：**必要性与可替代性**、**开源许可证与本项目兼容性**（警惕强传染性或未声明许可的包）、**维护活跃度与安全响应记录**、**传递依赖深度及客户端包体积影响**。

#### 正例

```ts
// 1. 清晰隔离客户端公开配置：缺失必需配置时显式报错，绝不硬编码私钥或敏感默认值
export interface PublicRuntimeConfig {
  readonly apiBaseUrl: string;
  readonly appEnv: 'development' | 'staging' | 'production';
}

export function readPublicConfig(env: Record<string, string | undefined>): PublicRuntimeConfig {
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim();
  if (!apiBaseUrl || !/^https?:\/\//.test(apiBaseUrl)) {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  const rawEnv = env.VITE_APP_ENV ?? 'development';
  if (rawEnv !== 'development' && rawEnv !== 'staging' && rawEnv !== 'production') {
    throw new Error(`Unsupported VITE_APP_ENV value: ${rawEnv}`);
  }
  return { apiBaseUrl, appEnv: rawEnv };
}

// 2. 运行时特性检测：不依赖 build.target 猜测浏览器必然具备某项运行时 API
export async function copyShareLink(url: string): Promise<'copied' | 'manual-fallback'> {
  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    await navigator.clipboard.writeText(url);
    return 'copied';
  }
  return 'manual-fallback';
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

#### 人工评审要点

- 核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill
- 核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策
- 核对带客户端暴露前缀的环境变量（如 VITE_*、NEXT_PUBLIC_*、NUXT_PUBLIC_*、PUBLIC_*）仅包含可公开配置，不含密钥、私密令牌、数据库地址或内部签名凭据
- 核对新增第三方依赖均给出不可替代用途、开源许可证类型（与本项目许可兼容）、传递依赖与包体影响及近期维护状态评估

---

## 第 17 章 工程架构、模块边界与大型项目治理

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
   - 严禁模块间形成 `A -> B -> A` 的循环导入；当多个领域模块需要共享接口类型或校验逻辑时，应将共享契约下沉至共同依赖的基础契约模块；
   - 公共导出入口优先使用显式具名导出（`export { ... }` / `export type { ... }`），避免将含顶层副作用的模块或整套重型依赖无差别 `export *` 塞入巨型单一桶文件，以免拖慢热更新并破坏 Tree-Shaking。

#### 正例

```ts
// 1. 底层共享契约：src/shared/contracts/money.ts（无上层业务依赖）
export interface MoneyAmount {
  readonly currency: 'CNY' | 'USD';
  readonly minorUnits: number;
}

// 2. 订单领域公共入口：src/modules/orders/index.ts（显式具名导出稳定契约，隐藏 internal/）
export { calculateOrderSummary } from './internal/summary.js';
export type { OrderDraft, OrderSummary } from './internal/types.js';

// 3. 结账领域消费方：src/modules/checkout/checkout-service.ts（仅通过公共入口与共享契约单向依赖）
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';
import type { MoneyAmount } from '../../shared/contracts/money.js';

export function buildPayableAmount(draft: OrderDraft): MoneyAmount {
  const summary = calculateOrderSummary(draft);
  return summary.total;
}
```

#### 反例

```ts
// 违规 1：结账模块穿透至订单模块私有内部文件，直接耦合未承诺稳定的缓存实现
import { __rawOrderCache } from '../orders/internal/order-cache.js';
// 违规 2：形成循环依赖（orders/internal/summary.ts 反向导入 checkout/checkout-service.ts）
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

#### 人工评审要点

- 核对跨领域模块的 import 路径仅指向目标模块的稳定公共入口（如模块 index 导出或 package.json 的 exports 子路径），未穿透访问对方 internal/、private/ 或深层内部文件
- 核对依赖方向保持单向（应用装配层 -> 业务领域层 -> 共享基础/契约层），共享基础层不存在反向导入特定业务领域代码的情况
- 核对模块之间不存在运行期循环引用（A -> B -> A），跨模块共享的数据模型与常量已下沉至独立的公共契约模块
- 核对公共入口优先采用显式具名导出且无意外顶层副作用，避免无节制 export * 暴露内部辅助实现或破坏 Tree-Shaking

---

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
   - **独立子工程隔离**：当同一仓库内并存框架主版本冲突、TypeScript 或编译器插件 peer 范围互斥、或生命周期截然不同的子系统（如新版应用与待下线遗留后台）时，应通过独立目录、独立 `package.json` 与独立权威锁文件隔离安装与构建，**严禁把冲突依赖硬塞进同一根依赖树**。
2. **存量架构改造优先渐进演进而非盲目重写**：
   - 面对高业务复杂度或持续迭代的存量前端项目，优先按路由入口、业务垂直切片或独立组件边界实施渐进替换（绞杀者模式），保证每个阶段都有真实可运行产物、自动化回归基线与明确回滚路径；
   - 在未盘清隐性业务规则与等价验收用例前，慎做冻结业务需求数月的大爆炸式整体重写。
3. **沉淀清晰的架构决策边界**：
   - 仓型调整或引入独立隔离目录时，应在架构文档中注明各子工程的职责归属、各自验证命令、共享契约方式以及临时隔离目录的最终退出条件。

**接手时用一条可回退路径试拆。** 先画出筛选条件从路由到请求再到列表的传递过程，固定旧入口的地址、请求和错误恢复行为。先替换内部解析函数，保留公开调用约定。目录重组与行为改变分开评审。

#### 正例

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
    "verify:workspace": "npm run verify --workspaces --if-present",
    "verify:legacy": "npm --prefix legacy-admin ci && npm --prefix legacy-admin run verify"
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

固定相同输入对比空条件、重复参数、前进后退和接口失败。若分页重置规则随拆分改变，先恢复原边界或单独确认需求，再推广到其余页面。

- **仅人工审核（`manual-only`）**：仓库拓扑合理性与迁移路径可行性无法通过静态代码检查器判断，应在架构评审（RFC/ADR）中结合依赖版本矩阵、构建耗时与回滚预案共同评估。

#### 人工评审要点

- 核对引入 Workspace / Monorepo 编排前是否确实存在多应用高频复用共享包的诉求，避免为单一前端应用过早叠加多层构造成本
- 核对存在不可调和的框架大版本、TypeScript 主版本或构建工具冲突的子工程是否采用独立目录与独立锁文件隔离，未通过强装参数或关闭类型检查硬合依赖树
- 核对存量系统升级或架构改造方案是否拆分为可独立交付、可等价验证且支持回滚的渐进切片，而非无验证基线的长周期整体重写

---
