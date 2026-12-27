---
name: modern-frontend-guidelines
description: 'Use for implementing, debugging, refactoring or independently reviewing frontend web behavior, UI, accessibility, framework and SSR boundaries, API integration or release evidence. Search offline single-rule cards by task signals, then confirm stack, version and rendering mode. Includes Chinese and English task prompts.'
license: Apache-2.0
metadata:
  version: '1.0.0'
  handbook: '现代前端开发手册（凌霄版）'
  ruleCount: '138'
  chapterCount: '20'
---

# Modern Frontend Guidelines（凌霄版 v1.0.0）

**先分级。** 任务已明确时，跳过提示词库。不要整读 `workflows.md`。仅在用户需要提示词时，搜索[任务模板](./workflows.md)的 `###` 标题，截取对应语言的一节。纯文档错字直接核对差异与格式，不加载卡片。其余任务先核对目标包，再只查直接相关的卡片。

高影响硬触发：命中文件、下载、导出、跨请求、共享状态、并发、乱序、竞态、非幂等、回执、权限、安全、支付或持久写入，直接判 T3，不得降为 T2，即使表面只是请求或界面变化。 Hard triggers: files, downloads, exports, cross-request, shared state, concurrency, out-of-order behavior, races, non-idempotent writes, uncertain receipts, permissions, security, payments or persistent writes. Each hard trigger requires T3 and must never downgrade to T2.

Skip workflows.md for an existing task. Only extract one matching section for a prompt request. Reviews are read-only by default. Check the lockfile and rendering mode. Do not read the full dictionary or JSON router. Query matching rows only. Read the matching card first. If the card marks **必读正文**, run `node scripts/lookup.mjs --spec <ID>` from the skill directory and extract the bounded rule specification before acting or reviewing. Do not rely on the summary alone. For exceptions or evidence, extract the linked rule up to the next rule heading. Full clauses are in Chinese.

## Step-0 核对上下文

1. 先确认业务目标、基线、候选、用户允许的动作和验收条件。审核默认只读，整改单独授权。读项目指令、已有差异和真实入口，保护未提交工作。
2. 核对目标子包的锁文件、`package.json`、运行环境、编译与浏览器目标、路由、框架版本和渲染模式。沿用项目的包管理器，查找可复用的组件、主题、请求客户端和测试命令。缺版本证据时保守选取，不推定项目可放弃兼容或数据。新建空项目先确认选型。仅需裁决技术栈分歧时查 `FE-AGT-002`。
3. 不要整读 [任务信号字典](references/11-gate-dictionary.md) 或 [机器路由 JSON](references/00-signal-router.json)。只搜索命中行；JSON 必须用脚本解析并只输出命中记录。根据代码中的 API、DOM 属性、事件名、错误路径和业务词找候选，再打开匹配的[单条规则卡](rules/)；需要完整条件、例外、正反例或证据时，定位切片中的 `### FE-…` 标题，只取该条，到下一个规则标题前停止。规则卡里的适用范围是筛选条件，不代表对未列版本的支持承诺。
4. 关联规则只在当前反例触及其条件时追加读取。记录为何纳入或排除，停止条件是当前正常路径、失败恢复路径和影响到的副作用都能由已读条款裁决；不得递归展开全部关联规则。

已知 ID 时直接打开 `rules/<ID>.md`。在 Skill 根目录运行 `node scripts/lookup.mjs setInterval` 或 `node scripts/lookup.mjs "Content-Type"`，最多显示 6 个候选。可一次传多个信号。查询明确包含 Next.js、SvelteKit、Nuxt、React、Vue、Angular 或 Svelte 时，会保留通用规则并过滤其他框架专属候选；泛词仍需人工核对。无 Node 时用 `rg -i -F -m 6 -- "setInterval" references/11-gate-dictionary.md`。

From the skill directory run `node scripts/lookup.mjs "aria-modal"` or search up to six literal dictionary hits. Open `rules/<ID>.md` directly for known IDs. When a query names Next.js, SvelteKit, Nuxt, React, Vue, Angular or Svelte explicitly, the script keeps generic rules and filters unrelated framework-specific candidates. Generic signals still need manual scope checks. Use only applicable generic rules for unlisted versions or frameworks. Verify APIs against the target version before use. T0 covers nonfunctional text and docs (diff and formatting). T1 covers invisible internal logic (targeted tests, lint and types). T2 adds visible behavior, styling and requests (affected tests and browser paths). T3 adds security, files, concurrency or writes (isolated dependencies and independent outcome checks). Escalate on uncertainty. Preserve project gates.

## 技术栈与版本边界

- 先依据目标子包锁文件、配置和真实入口识别语言、框架版本、SSR/CSR/SSG 与浏览器目标。规则的 `适用范围` 需逐维匹配，缺少版本证据时不得按最高版本推定。
- 对 Solid、Astro、React Native、小程序等未列目标，以及未列框架版本，只可使用确实适用的通用 HTML/CSS/JavaScript/TypeScript/API 规则。框架专属规则及 API 必须先核对该目标版本的一手文档或源码，否则标为未验证并避免引入该 API。
- `references/` 是完整章节材料，`rules/FE-*.md` 是单条执行卡。卡片用于定位和执行常见检查。裁决以同版本正式条款为准，样板端点、限值和工具路径只约束该样板。

| 目标项目                 | 版本判定与处理                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| React 18                 | React 19 的 `use` 例外不能用于传统 Hook。查目标版本资料，不能拿 19.x 卡作为 18 的适用依据。   |
| Vue 3.0–3.4              | 侦听器用回调参数 `onCleanup`，不静态导入 3.5 的 `onWatcherCleanup`。                          |
| 其余版本、跨端或未知宿主 | 比对卡片的宿主、阶段和版本。仅使用各维度均适用的规则，不能将浏览器 DOM 约束直接移植到原生端。 |

## 任务与验证等级

按本次变更实际影响选择最低充分等级，不为格式或文案修改例行跑全套验证：

| 等级              | 任务边界                                                                                               | 最低验证                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| T0 文档与静态内容 | 只改文字、注释或文档，不改运行时代码、样式、语义或生成逻辑                                             | 差异与格式检查；涉及链接、生成内容时检查相应链接或生成漂移                   |
| T1 局部逻辑       | 纯计算、类型或内部状态变化，不改变用户可见状态、交互、布局或外部副作用                                 | 相关单测，加受影响的 lint/typecheck；说明为何不需要浏览器行为验证            |
| T2 用户行为       | 任何可见状态、交互、表单、路由、请求、响应式布局或键盘行为变化                                         | 相关单测与真实浏览器交互；覆盖正常、失败恢复和关键键盘/视口路径              |
| T3 高影响副作用   | 权限、安全、文件、下载、导出、跨请求或共享状态、并发、乱序或竞态、非幂等写入、支付或持久数据、未知回执 | T2 中适用项，加隔离真实依赖或独立回读/回执验证；缺少环境时明确阻断的验收范围 |

边界不清时升级，保留项目门禁。等级只确定验证边界，不替代项目自己的门禁。报告本次适用检查的命令、退出码和证据，未执行项写明原因；不得用低等级规避风险或把不适用项写成通过。

## 按任务找规则卡

| 实际任务               | 搜索信号                                           | 首卡与边界                                                                                                                                                                                                                                              |
| ---------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 原生 TS 6 搜索页       | `clear`, `AbortController`, `Promise`, `unknown`   | [FE-HTML-001](rules/FE-HTML-001.md)、[FE-ASYNC-001](rules/FE-ASYNC-001.md)、[FE-TS-001](rules/FE-TS-001.md)、[FE-TS-002](rules/FE-TS-002.md)。无框架时排除 Hooks。                                                                                      |
| React 19 + Next.js 16  | `useEffect`, `useMemo`, `App Router`, `SSR`        | [FE-REACT-002](rules/FE-REACT-002.md)、[FE-REACT-003](rules/FE-REACT-003.md)、[FE-REACT-007](rules/FE-REACT-007.md)。只有首屏服务端数据时再读 [FE-SSR-001](rules/FE-SSR-001.md)、[FE-SSR-002](rules/FE-SSR-002.md)、[FE-SSR-008](rules/FE-SSR-008.md)。 |
| Vue 3.5 + Nuxt 4       | `onWatcherCleanup`, `useAsyncData`, `Nuxt`         | [FE-VUE-002](rules/FE-VUE-002.md)。Nuxt 首屏数据再读 [FE-SSR-003](rules/FE-SSR-003.md)，Vue 3.4 不照搬 3.5 API。                                                                                                                                        |
| Angular 22 详情组件    | `signal`, `DestroyRef`, `strictTemplates`          | [FE-ANG-001](rules/FE-ANG-001.md)、[FE-ANG-002](rules/FE-ANG-002.md)、[FE-ANG-006](rules/FE-ANG-006.md)。有服务端水合才加 [FE-SSR-001](rules/FE-SSR-001.md)、[FE-SSR-008](rules/FE-SSR-008.md)。                                                        |
| Svelte 5 + SvelteKit 3 | `$state`, `$effect`, `load`                        | [FE-SVELTE-001](rules/FE-SVELTE-001.md)、[FE-SVELTE-002](rules/FE-SVELTE-002.md)。服务端 load 再查 [FE-SSR-004](rules/FE-SSR-004.md)。                                                                                                                  |
| 弹窗键盘审核           | `role="dialog"`, `aria-modal`, `Escape`, `focus()` | [FE-A11Y-001](rules/FE-A11Y-001.md)。触发项移除时核对焦点落点。                                                                                                                                                                                         |
| 接口与安全审核         | `fetch`, `Content-Type`, `innerHTML`, `v-html`     | [FE-API-001](rules/FE-API-001.md)、[FE-API-002](rules/FE-API-002.md)，按数据进入 DOM 的路径补 [FE-SEC-001](rules/FE-SEC-001.md)。                                                                                                                       |
| 接手、重构与交付审核   | 模块依赖、实际命令、正反例、失败恢复               | [FE-ARCH-001](rules/FE-ARCH-001.md)、[FE-AGT-001](rules/FE-AGT-001.md)、[FE-GATE-002](rules/FE-GATE-002.md)。                                                                                                                                           |

## 从代码信号找反例

先选一个动作，再按需补查。批量批准查 `FE-UX-005` 与 `FE-API-006`。文件上传或导出查 `FE-API-007`、`FE-API-008` 与 `FE-SEC-005`。AI 交付或独立审核查 `FE-AGT-004` 至 `FE-AGT-006`。发布前查 `FE-GATE-003`。

在字典中只搜索命中行，或用脚本解析机器可读[信号索引](references/00-signal-router.json)，只打印匹配的标题、等级、信号、作用域和卡片路径。它含手工映射的常见代码信号，不是静态代码扫描器。`detailPath` 相对 JSON 文件所在目录解析。例如“空页续查”会指向 `FE-API-003`，页面反馈再按实际反例查 `FE-UX-008`。命中后先读单条卡片，再按实际反例展开关联条款。

Resolve `detailPath` relative to the JSON file. Stop when the known requirements, failures and side effects are covered. Never expand the entire related-rule graph.

- `count || 10` 对库存为零会怎样？搜 `||`, `count`, `undefined`，先读 `FE-GEN-001`。看到未校验的响应类型断言时再读 `FE-TS-002`。
- 清空按钮在表单内是否触发提交？搜 `<button`, `type="button"`, `focus()`，先读 `FE-HTML-001`，再按焦点反例查 `FE-A11Y-001`。
- 事件处理器只在请求成功时更新页面？搜 `addEventListener`, `AbortController`, `Promise`，先读命中卡片，再决定是否需要 `FE-TS-001` 或 `FE-PERF-003`。

章节切片仅在单条卡片不足以裁决时使用：[01](references/01-foundations-html-css.md)、[02](references/02-javascript-typescript.md)、[03](references/03-components-react.md)、[04](references/04-vue-angular-svelte.md)、[05](references/05-ssr-meta-frameworks.md)、[06](references/06-api-async.md)、[07](references/07-ux-a11y.md)、[08](references/08-perf-security.md)、[09](references/09-engineering-architecture.md)、[10](references/10-testing-ai-gates.md)。

## 执行与交付

- 同一维度满足任一候选值，跨维度同时满足。先遵守安全边界和项目契约，再按更具体的作用域取规则。浏览器专用 API 放在客户端生命周期，SSR 按请求隔离。未知写入结果先回读，通用重试建议不能覆盖非幂等限制。相交且互不包含的要求冲突时查明示例外或交人工裁决。强制条款须满足或留存有效例外证据，偏离推荐要说明理由，参考项自选。工具覆盖程度不改变等级。需要偏离强制要求时，使用下方统一的例外记录字段。
- 编码前独立写出正常与反例预期。沿真实入口核对用户可见结果、请求、副作用和恢复。新增数据页或修改数据状态流时按 `FE-AGT-003` 验证五态、键盘、真实操作和必要文案。静态草图须明确标识，不能冒充功能交付。
- 审核按根因列编号、位置、触发、实际、预期、影响与关闭条件。分清已证实问题、建议和未验证项。修复保留失败用例，复跑原反例、对照与受影响路径。已通过项仅在有相关变化、证据失效或新反例时重开。
- 依任务等级记录适用检查的命令、退出码、结果与环境。记录失败、未执行、不适用和风险。不得弱化门禁或用截图、构建、Mock 冒充实测。发布准备检查不授权部署、发布或删除数据。

## 强制规则例外记录

仅在条款明确允许或有权责任人完成正式评审后记录例外。每条记录包括：

- 规则 ID 与版本、偏离内容、受影响模块和用户/运行范围
- 业务原因、替代控制和残余风险
- 批准人及批准依据
- 生效日期、到期/复查日期与撤销条件
- 验证证据、责任人及未完成事项

未获适用项目流程要求的批准前，例外保持未批准状态，不能写成已接受风险。
