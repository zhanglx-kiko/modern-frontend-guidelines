---
name: modern-frontend-guidelines
description: 'Use for implementing, debugging, refactoring or independently reviewing frontend web behavior, UI, accessibility, framework and SSR boundaries, API integration or release evidence. Select offline Lingxiao rules by stack, version and rendering mode. Includes Chinese and English task prompts.'
license: Apache-2.0
metadata:
  version: '0.1.0'
  handbook: '现代前端开发手册（凌霄版）'
  ruleCount: '122'
  chapterCount: '20'
---

# Modern Frontend Guidelines（凌霄版 v0.1.0）

在目标项目前端任务中使用。纯后端工作不套用框架规则。需要任务模板时读[中英文任务提示词](./workflows.md)对应小节。目录可独立复制，正文和字典均在本地。

For English prompts, open [workflows.md](./workflows.md) and find “Choose a task prompt”. Replace every bracketed placeholder with project evidence before execution. Keep reviews read-only by default. Check the target package version and rendering mode, then follow the ID in the [dictionary](references/11-gate-dictionary.md) to the matching rule. Each has an English title and summary. Full clauses are in Chinese.

## Step-0 核对上下文

1. 先确认业务目标、基线、候选、用户允许的动作和验收条件。审核默认只读，整改单独授权。读项目指令、已有差异和真实入口，保护未提交工作。
2. 依 `FE-AGT-002` 核对目标子包的锁文件、`package.json`、运行环境、编译与浏览器目标、路由、框架版本和渲染模式。沿用项目的包管理器，查找可复用的组件、主题、请求客户端和测试命令。缺版本证据时保守选取，不推定项目可放弃兼容或数据。新建空项目先确认选型。
3. 按任务选下面的切片，必要时先搜 [11 门禁字典](references/11-gate-dictionary.md) 的规则 ID。核对具体条款的作用域、例外与检查边界。切片缺失时指出文件和受影响判断，继续有证据的部分，不编造引用。

## 选片示例

| 实际任务                      | 起读位置                                                                                                                                                                                       | 选择与排除                                                                                                                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 原生 TS 6 搜索页              | [01 HTML 与 CSS](references/01-foundations-html-css.md#fe-html-001)、[02 JS 与 TS](references/02-javascript-typescript.md#fe-ts-001)、[06 API 与异步](references/06-api-async.md#fe-async-001) | `FE-HTML-001` 查清空按钮，`FE-ASYNC-001` 查旧响应，`FE-TS-001` 查 Promise 拒绝，`FE-TS-002` 查未知载荷。无框架时跳过 Hooks。                                                                |
| React 19 列表和 Next.js 16    | [03 组件与 React](references/03-components-react.md#fe-react-002)                                                                                                                              | `FE-REACT-002` 查 Hooks 位置。App Router 首屏再读 [05 SSR](references/05-ssr-meta-frameworks.md#fe-ssr-001) 的 `FE-SSR-001`、`FE-SSR-002`，核对请求隔离与客户端边界。纯 CSR 不套 SSR 条款。 |
| Vue 3.5 筛选和 Nuxt 4         | [04 Vue、Angular 与 Svelte](references/04-vue-angular-svelte.md#fe-vue-002)、[05 SSR 与元框架](references/05-ssr-meta-frameworks.md#fe-ssr-003)                                                | `FE-VUE-002` 查监听清理，Vue 3.4 不照搬 3.5 API。Nuxt 通用渲染另读 [05 SSR 与元框架](references/05-ssr-meta-frameworks.md#fe-ssr-003) 的 `FE-SSR-003`，核对首屏请求次数。                   |
| Angular 22 详情组件           | [04 Vue、Angular 与 Svelte](references/04-vue-angular-svelte.md#fe-ang-001) 的 `FE-ANG-001`、`FE-ANG-002`                                                                                      | 查派生状态、严格模板与销毁后资源清理。若该路由有水合，再读 [05 SSR 与元框架](references/05-ssr-meta-frameworks.md#fe-ssr-001) 的 `FE-SSR-001`。                                             |
| Svelte 5 Runes 和 SvelteKit 3 | [04 Vue、Angular 与 Svelte](references/04-vue-angular-svelte.md#fe-svelte-001) 的 `FE-SVELTE-001`、`FE-SVELTE-002`                                                                             | 按组件确认模式，避免将 Runes 要求套到旧语法。服务端 load 加读 [05 SSR 与元框架](references/05-ssr-meta-frameworks.md#fe-ssr-004) 的 `FE-SSR-004`，查并发用户隔离。                          |
| 弹窗键盘审核                  | [07 交互与无障碍](references/07-ux-a11y.md#fe-a11y-001)                                                                                                                                        | `FE-A11Y-001` 查关闭后焦点，触发项被移除也要有合理落点。复用设计优先查 [03 组件与 React](references/03-components-react.md#fe-cmp-002) 的 `FE-CMP-002`。                                    |
| 接口与安全审核                | [06 API 与异步](references/06-api-async.md#fe-api-001) 和 [08 性能与安全](references/08-perf-security.md#fe-sec-002)                                                                           | `FE-API-001` 对照真实响应，`FE-API-002` 核实结果未知时的处理，`FE-SEC-002` 查公开配置和日志脱敏。                                                                                           |
| 接手、重构与交付审核          | [09 工程与架构](references/09-engineering-architecture.md#fe-arch-001)、[10 测试、AI 与门禁](references/10-testing-ai-gates.md#fe-agt-001)                                                     | `FE-ARCH-001` 查依赖方向，`FE-AGT-001` 区分实测和推断，`FE-GATE-002` 查反例能否让检查真实失败。                                                                                             |

## 从代码信号找反例

先选一个动作，再按需补查。批量批准查 07 的 `FE-UX-005` 与 06 的 `FE-API-006`，逐项核对成功、拒绝和未知。文件上传或导出查 06 的 `FE-API-007`、`FE-API-008` 与 08 的 `FE-SEC-005`。AI 交付或独立审核从 10 的 `FE-AGT-004` 至 `FE-AGT-006` 分辨假动作、越界修改与复验责任。发布前按 `FE-GATE-003` 核对实际执行范围。

在字典中搜编号、标题或业务词。例如“空页续查”会指向 06 的 `FE-API-003`，页面反馈再查 07 的 `FE-UX-008`。

Search the dictionary by title, ID or keyword such as “empty page”. Open the linked slice and find the heading that starts with the ID. If a slice is missing, identify the affected check and continue with the available evidence.

- `count || 10` 对库存为零会怎样？按 01 的 `FE-GEN-001` 对照零值与缺失值。看到未校验的响应类型断言时，再按 02 的 `FE-TS-002` 送入缺字段的样本。
- 清空按钮在表单内是否触发提交？按 01 的 `FE-HTML-001` 记录点击与键盘操作产生的请求，再按 07 的 `FE-A11Y-001` 检查按钮消失后的焦点。
- 事件处理器只在请求成功时更新页面？按 02 的 `FE-TS-001` 追查拒绝处理，按 08 的 `FE-PERF-003` 核对卸载后监听器与在途任务的释放。

## 执行与交付

- 同一维度满足任一候选值，跨维度同时满足。先遵守安全边界和项目契约，再按更具体的作用域取规则。相交且互不包含的要求冲突时查明示例外或交人工裁决。强制条款须满足或留存有效例外证据，偏离推荐要说明理由，参考项自选。工具覆盖程度不改变等级。
- 编码前独立写出正常与反例预期。沿真实入口核对用户可见结果、请求、副作用和恢复。数据页按 `FE-AGT-003` 验证五态、键盘、真实操作和必要文案。静态草图须明确标识，不能冒充功能交付。
- 审核按根因列编号、位置、触发、实际、预期、影响与关闭条件。分清已证实问题、建议和未验证项。修复保留失败用例，复跑原反例、对照与受影响路径。已通过项仅在有相关变化、证据失效或新反例时重开。
- 依 `FE-AGT-001` 分列格式、静态、类型、单测、构建和真实浏览器的命令、退出码、结果与环境。记录失败、未执行、不适用和风险。不得弱化门禁或用截图、构建、Mock 冒充实测。发布准备检查不授权部署、发布或删除数据。
