# 参与贡献与仓库维护指南

欢迎参与《现代前端开发手册（凌霄版）》（Modern Frontend Guidelines，手册版本 `1.0.1`）的规则共建、工具验证与样板完善。

本仓库维护规则见根目录 [`AGENTS.md`](./AGENTS.md)；规范体系与作用域细则见 [`docs/rule-authoring-and-governance.md`](./docs/rule-authoring-and-governance.md)。

---

## 1. 新增或修订正式规则流程

1. **确认归属章节与受控领域**：核对 [`handbook/chapters.json`](./handbook/chapters.json)。如启用新领域，先登记领域代码及所属章节；严禁复用 `retiredIds` 中的退役编号。
2. **核验一手来源**：实际打开并核对标准、官方文档或工具说明，在 [`handbook/sources.json`](./handbook/sources.json) 登记来源键、类型（`STANDARD` / `FRAMEWORK` / `OFFICIAL` / `INDUSTRY` / `TOOL` / `LX`）、官方 URL（`LX` 为 `null`）、章节定位、适用版本、核验日期及采用边界。不得为凑来源数加入未引用条目，不得复制大段第三方指南。
3. **编写单条规则文件**：在 `handbook/rules/<domain-lowercase>/<ID>.md` 创建或编辑规则，严格遵循下方模板，确保元数据与正文不重复定义。在 `handbook/rules-en/<domain-lowercase>/<ID>.md` 同步维护[英文六段正文和示例](./docs/rule-authoring-and-governance.md#1-唯一事实源ssot与派生产物关系)。
4. **同步工具、夹具与测试**：
   - 若规则具备静态检查器，同步配置 `eslint.config.mjs` 或 `stylelint.config.mjs`，在 `fixtures/lint/compliant/` 与 `fixtures/lint/violations/` 补充成对正反例，并更新 `fixtures/lint/manifest.json`；
   - 若规则涉及运行时、交互或无障碍行为，在 `examples/rule-explorer/` 与 `tests/unit/`、`tests/e2e/` 同步补充可复验测试。
5. **重新生成并全量验证**：运行 `npm run generate` 更新派生产物，随后运行 `npm run verify` 通过全部检查。

---

## 2. 正式规则模板与受控 Markdown 子集

本仓库对规则正文的 Markdown 实施**受控子集约定**，确保 `handbook/` 校验器、派生产物生成脚本与 `Rule Explorer` 浏览器渲染器严格一致、无静默丢文且无解析停滞风险：

- **禁止 H2 前置正文与未登记 H2 标题**：Frontmatter 之后必须直接进入 6 个标准二级标题（`## 正文规定` -> `## 原因与典型错误后果` -> `## 正例` -> `## 反例` -> `## 例外与不适用条件` -> `## 检查方式与覆盖边界`），禁止添加未登记的额外 `##` 标题或一级标题 `#`（代码块内部除外）。
- **受支持的块级语法**：普通段落、子标题（`###` / `####`）、无序列表（`- ` / `* `）、有序列表（`1. `）、引用块（`> `）及符合 CommonMark 0.31.2 §4.5 的围栏代码块。
- **围栏代码块规则**：支持 0–3 空格缩进的 3 个及以上反引号（`` ` ``）或波浪线（`~`）围栏；允许携带信息串（如 ` ```js title="example" `），但反引号围栏的信息串不得包含反引号字符；闭合围栏须使用相同字符且长度不小于起始围栏；正式规则文件**禁止未闭合围栏**。
- **安全输出边界**：浏览器端解析器全程使用 `textContent` 构建 DOM，严禁向 `innerHTML` 写入未经转义的 Markdown 内容。

````markdown
---
id: FE-DOMAIN-001
titleZh: 简明准确的中文规则标题
titleEn: Accurate human-authored English rule title
summaryEn: Concise human-authored English summary for the quick reference index.
level: 强制 # 可选：强制 | 推荐 | 参考
chapter: '02'
domain: DOMAIN
status: active # 可选：active | deprecated | replaced
introducedIn: '1.0.0' # 填这条规则首次出现的版本；之后新增的规则填届时版本，别照抄这里的旧值
scope:
  hosts: [browser]
  phases: [authoring, client-runtime]
  languages: [typescript]
  languageVersion: TypeScript 6.0 (strict)
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 具体适用的前端工程场景
sources:
  - key: registered-source-key
    basis: 本条采用的具体事实或工程依据
    boundary: 明确区分标准事实、工具选项与凌霄版自主工程裁决的边界
verification:
  methods: [static, manual] # 可选：static | type | unit | browser | manual
  coverage: partial # 可选：full-for-scoped-condition | partial | manual-only
  coverageSummary: 说明自动化检查能覆盖什么、不能覆盖什么
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 静态或自动测试无法覆盖的人工评审要点
exceptions:
  allowed: true
  summary: 例外原则说明
  conditions:
    - 明确的例外或不适用条件
  approvalAndVerification: 例外审批与验证方式
relatedRules: []
keywords:
  zh: [中文检索词]
  en: [english keyword]
---

## 正文规定

写清清晰、可执行、边界明确的规定内容。

## 原因与典型错误后果

解释技术原理与违反后的真实工程后果。

## 正例

```ts
// 原创合规示例
```

## 反例

```ts
// 原创违规示例
```

## 例外与不适用条件

详细说明允许的例外场景及不适用边界。

## 检查方式与覆盖边界

说明实际配置的检查器/测试路径及其覆盖限制。
````

---

## 3. 文件修改与同步联动表

| 修改范围                                                                        | 必须同步核对与执行的命令                                                                                                                                                                                                                                                                                                                                                  |
| :------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `handbook/`（章节、来源或规则正文）                                             | 运行 `npm run generate` 同步根目录完整中文手册、`generated/`（含英文全文 `handbook.en.md`）、`skills/modern-frontend-guidelines/references/`、`skills/modern-frontend-guidelines/rules/` 与 `site/guide/`、`site/en/rule-reference.md`；再运行 `npm run verify:rules`、`npm run check:generated`、`npm run verify:skills`、`npm run verify:repo` 与 `npm run test:unit`。 |
| `eslint.config.mjs`、`stylelint.config.mjs`、`tsconfig*.json`、`fixtures/lint/` | 运行 `npm run verify:fixtures`、`npm run lint`、`npm run typecheck` 与 `npm run test:unit`，同步核对 `docs/tooling-and-coverage.md` 的覆盖边界表。                                                                                                                                                                                                                        |
| `examples/rule-explorer/` 或派生索引/详情 Schema                                | 运行 `npm run typecheck`、`npm run test:unit`、`npm run build`、`npm run test:e2e`，确保正常流程不依赖 Mock，异步乱序与键盘流程全部通过。                                                                                                                                                                                                                                 |
| `site/`（双语文档站与站内搜索）                                                 | 运行 `npm run docs:build` 与 `npm run verify:docs`，验证全部 20 章、英文速查跳转、双语完整与紧凑 ID、业务词及工具键 MiniSearch 查询与 `320px` 移动端抽屉。                                                                                                                                                                                                                |
| `examples/{react-next,vue-nuxt,angular,svelte-kit}/`                            | 运行 `npm run verify:examples`。React/Next 与 Vue/Nuxt 的静态检查由根仓 ESLint（含 `.tsx` / `.vue`）覆盖，样板分别执行类型检查、单测和构建；Angular 独立运行 `angular-eslint`，SvelteKit 独立运行 `svelte-check`、`eslint-plugin-svelte`、单测和构建。并发 SSR 隔离只覆盖 Next、Nuxt、SvelteKit，Angular 使用构建后的静态预览，不作为 SSR 验证。                          |
| `README.md`、`README_EN.md`、`AGENTS.md`、`ai/`、`docs/`                        | 保持中英文事实、版本号（`1.0.1`）与实际命令完全一致；运行 `npm run verify:repo` 与 `npm run verify:release-readiness` 检查所有相对路径、锚点与包元数据。                                                                                                                                                                                                                  |

---

## 4. 生成与全量校验命令

```bash
# 首次干净安装根仓与全部 5 个隔离子项目依赖
# 从零依赖开始，安装入口仅依赖 Node 内置模块，无需先安装根包
npm run ci:all
npx playwright install chromium

# 重新生成全部确定性派生产物
npm run generate

# 只读校验派生产物零漂移（不会修改磁盘）
npm run check:generated

# 分项检查
npm run verify:rules
npm run verify:skills
npm run verify:fixtures
npm run verify:repo
npm run verify:sources:online -- --json=target/source-online-verification.json
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run build
npm run test:e2e
npm run verify:release-readiness

# 核心全量校验 / 包含文档站与四大框架样板的一键总门禁
npm run verify
npm run verify:all
```

---

写入派生物只接受无参数 `npm run generate`，只读比对使用 `npm run check:generated`。变更来源登记后，同步两个 README、路线图首段及中英文站点首页的当前总数、外部数、核验数与 LX 数。历史记录保留当时数据。两项预检将磁盘正式文件与 Git 可见集合逐项比对。源码归档没有 `.git` 时只检查磁盘，单测仍需 Git 来构造临时夹具。

## 5. 提交变更的自检报告要求（遵循 `FE-AGT-001`）

提交 PR 或交付独立技术审核时，须在说明中如实分段列出：

1. 实际执行的命令与结果（分别列出格式、lint、正反例诊断、类型检查、单元测试、构建与浏览器 E2E）；
2. 针对交互或异步修复，给出可复验操作步骤与断言结果（不用静态截图或 Mock 替代真实外部验证）；
3. 明确列出**未执行项**、**未验证环境**（如未测试的浏览器或真实读屏器）及**不适用项**。

---

## 6. 版本维护、开源许可与第三方内容

- **版本与兼容性**：日常规则补充与修订保持当前版本号 `1.0.1` 不变，Node 支持范围锁定 `^24.15.0`（主验证基线 Node `24.24.0` LTS）；版本递增、发布标签或对外包分发由项目所有者统一决定。新增直接开发依赖须锁定精确版本，说明用途、来源、许可与维护成本，禁止使用 `--force` 或 `--legacy-peer-deps`。
- **文本格式**：全部受管文本文件统一使用 UTF-8 无 BOM 与 LF 换行（`.bat`/`.cmd` 除外），遵守 `.editorconfig` 与 `.gitattributes`。
- **开源许可与第三方材料**：本项目采用根目录 [`LICENSE`](./LICENSE) 中的 **Apache License 2.0**（与同系列 `modern-java-guidelines` 一致，`package.json` 同步声明 `"license": "Apache-2.0"` 并保持 `"private": true`；确认许可证不代表授权正式发布）。贡献者提交的文案与示例须为原创表达，严禁大段复制第三方企业风格指南或受限许可内容；若未来确有必须保留的第三方归属声明，再按实际义务处理，不创建无内容的空 `NOTICE`。
