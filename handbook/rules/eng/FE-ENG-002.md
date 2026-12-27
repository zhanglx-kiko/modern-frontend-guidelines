---
id: FE-ENG-002
titleZh: 明确构建编译目标、运行时能力与实测范围
titleEn: Separate build targets, runtime capabilities, and the tested scope
summaryEn: 'Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline. Public env-var secrets are governed by FE-SEC-002 and dependency evaluation by FE-ENG-003.'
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
    - 新增第三方前端依赖的必要性、许可证与供应链维护评审
sources:
  - key: webdev-baseline
    basis: 'web.dev Web Platform Baseline 将跨核心浏览器引擎支持度划分为 Widely Available 与 Newly Available 等清晰状态，可作为判断 Web 平台特性可用性与渐进增强边界的客观参考。'
    boundary: 'Baseline 反映主流浏览器引擎的规范支持阶段，并不意味着打包工具的 build.target 会自动注入缺失的运行时 API polyfill，也不替代在目标真实设备与浏览器上的兼容验证。'
  - key: lx-engineering-policy
    basis: '凌霄版构建治理建议：严格区分语法编译目标、运行时 API 能力与实测范围。公开环境变量密钥边界的主条为 FE-SEC-002，依赖引入评估的主条为 FE-ENG-003，本条只保留交叉引用。'
    boundary: '本条属于【推荐】级工程实践；具体支持的浏览器清单应结合项目基线执行。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '构建配置与兼容性口径是否混淆，需结合构建配置与真实浏览器测试范围人工核验。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill'
    - '核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策'
    - '核对新增第三方依赖已按主条 FE-ENG-003 完成评估留痕（本条不重复核查其细项）'
exceptions:
  allowed: true
  summary: '受控封闭运行时环境或隔离实验分支可按实际宿主调整浏览器基线与依赖评估流程。'
  conditions:
    - '明确限定在单一受控内核运行的内网终端或桌面容器（如固定版本 Electron），可依据实测内核版本采用高于 Baseline Widely Available 的特性，但须在工程文档写明宿主前提'
    - '一次性原型验证分支可临时评估候选第三方库，但合并进入主干或生产发布前必须补齐许可证、维护状态与包体核查'
  approvalAndVerification: '在项目依赖台账或变更说明中记录宿主基线或新增依赖评估依据。'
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
    - 第三方依赖治理
    - 开源许可证
  en:
    - build target
    - runtime capability
    - web platform baseline
    - dependency governance
    - license compliance
---

## 正文规定

1. **严格区分构建编译目标、运行时能力与实测范围**：
   - **构建编译目标**（如 TypeScript `target`、Vite `build.target`、CSS 降级目标）仅控制源码语法降级，**通常不会自动为缺失的浏览器 Web API 或标准库新增方法注入运行时 polyfill**；
   - 选用浏览器运行时 API 与 CSS 特性时，参考 **Web Platform Baseline** 评估支持状态：优先采用 `Widely Available` 特性；对 `Newly Available` 或实验性能力必须显式实施运行时特性检测与渐进降级，或经评估引入受控 polyfill；
   - 严禁把“配置了 `chrome111` / `firefox114` / `safari16.4` 构建目标”宣称为“已在上述全部浏览器实机测试通过”。
2. **公开环境变量与密钥边界见主条 FE-SEC-002**：公开变量下发时机与密钥禁入统一按 FE-SEC-002 执行，本条不重复规定。
3. **第三方依赖评估见主条 FE-ENG-003**：新增/升级依赖的必要性、许可、维护、安装脚本、传递依赖与包体评估统一按 FE-ENG-003 执行并留痕，本条不重复规定，避免两处维护漂移。

## 原因与典型错误后果

- **混淆编译目标与运行时能力**：在源码里调用较新的 Web API（例如某些新型标准集合方法或实验性 DOM API），构建顺利通过但旧版支持浏览器运行期直接抛出 `TypeError`，导致核心页面白屏；
- **依赖无序膨胀与供应链风险**：为几行简单格式化或校验逻辑引入多年停更、许可不明或携带数十个深层传递依赖的包，会显著增大首屏 JS 体积、拖慢构建并扩大安全漏洞与合规风险面。

## 正例

```ts
// 运行时特性检测：不依赖 build.target 猜测浏览器必然具备某项运行时 API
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
// 违规：误以为配置了现代 build.target 就一定存在对应运行时 API，不做任何能力检测直接调用
export async function copyWithoutDetection(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}
```

上述反例未核查目标运行环境的 `navigator.clipboard` 可用性，在非安全上下文或受限宿主下会直接抛出运行期异常。

## 例外与不适用条件

- 仅在受控内网固定内核容器（如明确锁死版本号的内部桌面壳）中运行的应用，可根据实测固定内核版本使用对应运行时 API，但仍须在架构文档注明适用宿主限制。
- 纯构建期 Node 开发依赖不计入浏览器首屏包体，但仍须核查开源许可证、Node 兼容范围与供应链来源可靠性。

## 检查方式与覆盖边界

- **仅人工审核（`manual-only`）**：构建目标声明与实际运行时能力是否匹配，无法由通用语法 linter 自动判定。
- 建议结合浏览器真实运行测试把关。
