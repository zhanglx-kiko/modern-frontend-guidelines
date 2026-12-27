---
id: FE-ENG-001
titleZh: 锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装
titleEn: Pin supported Node LTS and package manager ranges with a single lockfile for reproducible installs
summaryEn: 'Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, forbid --force or --legacy-peer-deps to mask incompatibilities, and keep framework toolchain versions inside their official compatibility matrix (for example Angular 22).'
level: 强制
chapter: '16'
domain: ENG
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - node
    - universal
  phases:
    - build
    - test
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 前端工程初始化、依赖升级与跨成员开发环境对齐
    - CI/CD 流水线干净安装与可复现构建交付
    - 框架工具链兼容矩阵核对（如 Angular 22 的 Node/TypeScript/RxJS 区间）
sources:
  - key: node-releases
    basis: 核对发布表中实际维护阶段和支持期限。
    boundary: 从 Node 27 起发布节奏调整，不能永久用奇偶性推断 LTS。
  - key: npm-cli-ci
    basis: 'npm CLI 11 官方文档明确定义 npm ci 严格依据 package-lock.json 执行干净安装，不改写锁文件并在 package.json 与锁文件不一致时直接失败退出，是 CI 与团队环境可复现安装的官方机制。'
    boundary: 'npm ci 文档仅界定 npm 包管理器的干净安装命令行为（pnpm 对应 --frozen-lockfile、Yarn 对应 --immutable）；锁定受支持 Node LTS 交集范围以及禁止使用 --force 与 --legacy-peer-deps 掩盖依赖冲突属于凌霄版工程治理要求。'
  - key: node-corepack
    basis: 'Node.js Corepack 文档说明 corepack enable 为 pnpm/yarn 设置代理并按 packageManager 声明取用版本；npm 的 shim 默认不启用，packageManager 写 npm 时实际仍用全局 npm。'
    boundary: '只支撑 Corepack 代理与 npm shim 的行为口径；npm 项目靠锁定 Node 版本并校验 npm --version 的做法属于凌霄版工程治理要求。'
  - key: angular-version-compatibility
    basis: 'Angular 官方 Version compatibility 矩阵（2026-12-16 核验）明确 Angular 22.x.x 要求 Node ^22.22.3 || ^24.15.0 || ^26.0.0、TypeScript >=6.0.0 <6.1.0 与 RxJS ^6.5.3 || ^7.4.0。'
    boundary: '本条版本矩阵仅适用于 Angular 22.x；不同 Angular 主版本对应的 Node/TypeScript/RxJS 区间须以对应版本官方 Version compatibility 文档为准，不可硬编码照搬到其他主版本。其他框架同理查各自官方兼容矩阵。'
  - key: lx-engineering-policy
    basis: '凌霄版工程环境强制治理条款：显式收敛 Node.js LTS 与包管理器兼容范围、保持单一权威锁文件并从根源解决 peerDependencies 冲突，可避免本地与 CI 解析出不同依赖树或运行时隐性崩溃。'
    boundary: '本条约束依赖安装可复现性与版本矩阵一致性，不强迫下游业务项目统一使用某一款包管理器或单一固定 Node 主版本，但要求所选版本处于受支持 LTS 且与核心工具链存在真实交集。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: 'scripts/check-engines-lockfile.mjs 查三件能机械判定的事：engines.node 已声明且不是无上限 >=、同目录恰好一份锁文件、scripts 里没有 --force/--legacy-peer-deps，并对仓根真跑；它查不到 engines 范围的完整语义（如 *、含 >= 的并集、<99 一类过宽上限、已 EOL 的主版本）、engines.npm 上限、.npmrc/CI/README 中的强装参数，也查不到版本范围与工具链的真实交集和 CI 是否干净安装，这些仍靠评审。'
  checkers:
    - tool: node-script
      ruleKey: check-engines-lockfile
      configRef: scripts/check-engines-lockfile.mjs
      optionsSummary: 'node scripts/check-engines-lockfile.mjs <工程根>（违规退出码 1，每项问题一行带 FE-ENG-001 前缀）'
      severity: error
      requireTypeInfo: false
      targetScopes:
        - repo-root
      targetPaths:
        - package.json
  fixtures:
    - fixtures/lint/compliant/fe-eng-001-engines-ok
    - fixtures/lint/violations/fe-eng-001-engines-bad
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核对 package.json 的 engines.node（及 .nvmrc / packageManager）限定在受支持的 Node.js LTS 主版本范围，未使用无上限的 >= 误放行不受支持的奇数或非 LTS 主版本'
    - '核对同一安装根目录仅提交一份权威锁文件（package-lock.json、pnpm-lock.yaml、yarn.lock 或 bun.lock 之一），不存在多套包管理器锁文件混存'
    - '核对 CI 配置与本地复现文档使用干净锁文件安装命令（如 npm ci、pnpm install --frozen-lockfile、yarn install --immutable），且严禁出现 --force 或 --legacy-peer-deps'
    - '核对 .npmrc 未写 legacy-peer-deps=true 一类静默开启强装的配置，engines.npm（及等效约束）带主版本上限，engines.node 范围不是 *、含 >= 的并集或已 EOL 主版本（检查器查不到这些形态）'
    - '核对包管理器版本锁定方式与所选工具匹配：pnpm/yarn 经 Corepack 按 packageManager 取用，npm 靠锁定 Node 版本并校验 npm --version，未误用 corepack enable 锁 npm'
    - '核对新增或升级依赖后同步提交锁文件变更，且在干净环境执行锁文件安装时零 peerDependencies 冲突告警或报错'
    - '核对 Angular 22.x 工程的 package.json engines 与开发依赖是否符合官方兼容矩阵（Node ^22.22.3 || ^24.15.0 || ^26.0.0，TypeScript >=6.0.0 <6.1.0，RxJS ^6.5.3 || ^7.4.0）；其他框架查各自官方矩阵'
exceptions:
  allowed: true
  summary: '仅允许公开发布的通用库包放宽对外兼容的 LTS 主版本并集，或经隔离评审的遗留子工程在独立目录维护独立锁文件；任何场景下均禁止使用 --force 或 --legacy-peer-deps 掩盖依赖不兼容。'
  conditions:
    - '面向外部用户发布的通用开源库可在 package.json 中声明多个受支持 LTS 主版本范围（如 ^22.22.0 || ^24.15.0），但仓库自身开发与 CI 仍须基于单一权威锁文件执行干净安装'
    - '因框架主版本冲突而按独立子工程隔离的遗留目录，可在各自独立子目录持有独立锁文件，但同一目录内严禁混存多种包管理器锁文件'
  approvalAndVerification: '需在仓库工程文档中记录 Node 与核心工具链版本交集计算依据，并在删除 node_modules 后的干净环境执行锁文件安装验证通过。'
relatedRules:
  - FE-ENG-003
  - FE-ENG-002
  - FE-GATE-002
  - FE-ANG-002
  - FE-ANG-006
keywords:
  zh:
    - Node LTS
    - 锁文件
    - npm ci
    - 可复现构建
    - 包管理器
    - 禁止强装
    - Angular 22版本矩阵
    - 工具链兼容矩阵
  en:
    - node lts
    - lockfile
    - npm ci
    - reproducible build
    - package manager
    - no legacy peer deps
    - angular 22 compatibility
    - toolchain compatibility matrix
---

## 正文规定

1. **锁定受支持的 Node.js LTS 与包管理器兼容范围**：
   - 必须在 `package.json` 的 `engines.node` 与 `engines.npm`（或所选包管理器的等效约束，并配合 `.nvmrc`、`packageManager` 字段）中显式声明受支持的 **Node.js LTS** 与包管理器范围；`packageManager` 只是声明，CI 须校验实际运行的包管理器版本与声明一致：pnpm/yarn 可启用 Corepack 按声明取用对应版本，但注意 Corepack 只随 Node 分发到 25 之前（`<25.0.0`），Node 25 起不再自带——用 25+ 的 pnpm/yarn 项目须先手动安装 Corepack（如 CI 里 `npm install -g corepack`）再 `corepack enable`，或改用其他方式锁定并校验包管理器版本，别假设它开箱就有；npm 的 Corepack shim 默认不启用、`corepack enable` 对 npm 不起作用，npm 项目须靠 setup-node 等方式锁定 Node 版本（npm 随 Node 分发）并校验 `npm --version` 与声明一致，不得把 Corepack 当作 npm 的版本锁定手段。该范围还须落在项目核心工具链（构建器、测试运行器、Lint 与类型检查器）声明的 `engines` 真实交集内；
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

5. **遵守框架官方工具链兼容矩阵**：采用 Angular `22.x` 的工程必须将运行环境与编译器版本锁定在官方支持范围内——Node.js `^22.22.3 || ^24.15.0 || ^26.0.0`、TypeScript `>=6.0.0 <6.1.0` 与 RxJS `^6.5.3 || ^7.4.0`，避免因不兼容编译器版本导致隐蔽元数据生成或增量编译错误。矩阵数值以来源登记的官方 Version compatibility 页为准，升级主版本时重新核对，不得照搬到其他主版本；其他框架同理查各自官方兼容矩阵，并与第 1 点的 `engines` 交集一并核对。

**先找安装边界。** 从实际 CI 工作目录向上查包管理器声明与工作区根。一个共享工作区通常由根锁文件管理。独立安装的样板可以各有自己的锁文件。看到多份锁文件先核对安装命令与归属，避免误删。

## 原因与典型错误后果

前端工程工具链（TypeScript、ESLint、Stylelint、Vite、Vitest、框架编译器插件等）对 Node 运行时及 peerDependencies 存在严格契约约束：

- 无上限的 `engines.node` 会让开发者或 CI 镜像落入不受支持的非 LTS 版本，导致原生模块编译失败或运行期行为异常；
- 混存多份锁文件或在 CI 中执行 `npm install`，会导致不同时间、不同机器拉取到不同的传递依赖小版本，使原本通过的构建和测试突然在无源码改动的情况下崩溃；
- 用 `--force` 或 `--legacy-peer-deps` 压制依赖解析错误并不会消除真正的不兼容，反而会把问题推迟到运行期或构建期，引发重复打包两份框架实例、TypeScript 类型服务崩溃或静态规则插件静默失效。

## 正例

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

## 反例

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

## 例外与不适用条件

- 公开发布的通用工具库或框架插件可在 `engines.node` 声明多个受支持 LTS 主版本的显式并集（如 `^22.22.0 || ^24.15.0`），但禁止开放无上限范围，且自身 CI 仍须以锁文件干净安装验证。
- 仓库内因历史原因独立隔离的遗留子工程可在其子目录保留独立的 `package.json` 与单一锁文件，但不得与根目录或其他包管理器锁文件混放。
- 使用 `--force` 或 `--legacy-peer-deps` 掩盖依赖不兼容**不设例外**。
- **非 Angular 22 主版本**：其他 Angular 主版本的 Node/TypeScript 版本要求应查阅对应版本的官方文档，不直接套用 Angular 22 区间。

## 检查方式与覆盖边界

在独立检出中将直接依赖改为锁中不满足的范围。npm 项目执行 `npm ci` 应非零退出且锁文件不变。用匹配清单作对照。该命令会重建依赖目录，避免对正在使用的工作区做破坏性试验。

- **静态检查切片（`static`，`partial`）**：`scripts/check-engines-lockfile.mjs` 查三件能机械判定的事——`engines.node` 已声明且不是无上限 `>=`、同目录恰好一份锁文件、`scripts` 里没有 `--force`/`--legacy-peer-deps`，并对仓根真跑；目录夹具在 `fixtures/lint/`（`.fixture` 后缀物化后运行）。检查器不判 LTS 身份与范围语义：`*`、`>=20.0.0 || >=22.0.0`、`>=20.0.0 <99`、`^18.0.0`（已 EOL）一类形态它都放行，`engines.npm` 上限与 `.npmrc`/CI/README 中的强装参数也不查，须按评审点人工核对。
- **人工审核边界（`manual`）**：依赖矩阵交集核算、CI 流水线脚本语义审查仍靠人工。
- 评审与交接时需核对 `package.json` 的 `engines.node` / `packageManager`、仓库版本控制中的锁文件清单、CI 工作流安装命令以及干净环境复跑 `npm ci`（或对应包管理器冻结锁文件安装命令）的实际日志。
