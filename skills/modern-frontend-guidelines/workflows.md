# 前端任务提示词 / Frontend task prompts

离线使用从 [SKILL.md](./SKILL.md) 选切片。找条款用[门禁字典](./references/11-gate-dictionary.md)。以下中文和英文提示词任选一组。

For offline use, choose slices in [SKILL.md](./SKILL.md). The [dictionary](./references/11-gate-dictionary.md) maps IDs to files. English prompts follow the Chinese set.

<!-- #region zh -->

## 按任务选提示词

替换方括号，复制对应的引文。附上允许读取的项目路径、脱敏样本和可用的隔离环境。明确授权的改动范围，未授权的部分保持只读。缺少材料时说明影响，继续能独立核实的部分。下列业务场景只作示例，以实际项目契约为准。

### 接手既有项目

> 只读接手 [子项目和用户任务]，以 [基线] 为准。从入口跟到状态、请求、渲染和测试，核对锁文件、框架实际版本、浏览器目标与渲染模式。列出可复用的组件、主题、客户端和验证命令，给出路径依据。版本冲突时保留两方证据，标明哪些选择需确认。输出一条正常路径、一条失败恢复路径和第一处可验证的改动建议。

查 `FE-AGT-002`、`FE-ARCH-001`。例如仓库根和子包使用不同工具时，先找真正构建该页面的脚本。

### 新功能与方案设计

> 在 [允许修改的模块] 为 [角色] 实现 [目标]，遵循 [业务契约和排除项]。先写可观察的成功条件、权限边界和一个反例，确定谁拥有状态、谁裁决写入、失败后如何恢复。复用现有组件和客户端，说明方案取舍后在授权范围内实现并测试。关键业务决定缺失时列出待确认项，勿编造接口。交付变更路径、正常与失败用例、真实副作用及未验证项。

查 `FE-CMP-001`、`FE-API-002`。例如批量批准部分失败时，核对每项结果和剩余选择，避免重发已成功项。

### 页面实现

> 根据 [页面需求、设计和接口契约] 在 [路由] 实现页面。把每个操作映射到真实动作与可见结果，列出复用的组件和样式变量。数据区覆盖加载、正常、空、失败和恢复。接口缺失请标记阻塞，禁止用假成功或假数据填补。检查键盘、窄屏、关闭弹窗后的焦点和错误恢复。交付操作步骤、预期与实测差异、证据和限制。

查 `FE-AGT-003`、`FE-CMP-002`。例如保存后重新打开记录，核实内容，单看提示无法确认写入。

### 代码独立审核

> 只读审核 [基线到候选的差异] 和受影响调用方，依据 [需求和测试范围] 独立写出预期。沿真实入口检查正常对照、非法输入、资源清理和异步乱序。按根因编号，列规则、文件行号、触发条件、实际与预期、影响和关闭条件。分清实测缺陷、静态可证问题、建议和缺证。无法运行时列复验步骤，无发现时说明覆盖范围。不要修改代码。

查 `FE-AGT-001`、`FE-TEST-002`。例如组件卸载后让旧请求失败，核实错误和加载标记均未回写。

### UI 与交互审核

> 只读审核 [页面和关键任务]，使用 [允许的环境、视口和输入方式]。逐项记录操作、焦点、状态、可见反馈、网络结果。试键盘开关弹窗、清空筛选、弱网失败后重试和连续提交。写入仅限已授权的隔离用例。查无效控件、虚假成功、整页溢出和干扰任务的文案。按影响输出复现路径、证据及验收条件，另列审美建议。只有截图时列出仍需操作验证的分支。

查 `FE-A11Y-001`、`FE-UX-001`、`FE-AGT-003`。例如弹窗确认后触发行消失，检查焦点是否落到下一处合理操作。

### 接口一致性审核

> 只读对照 [接口版本或契约]、[前端调用路径] 与 [脱敏实录]。逐字段列请求、响应、空值、枚举、权限、分页和异常映射，追到最终显示或写入。比较正常、无内容、错误和超时后结果未知的处理。注明请求次序、重试依据和证据出处。输出差异表、影响、修复责任与复验条件。仅有 Mock 时单列未联调范围，禁止据此认定服务端行为。

查 `FE-API-001`、`FE-API-002`、`FE-TS-002`。例如库存是 0 时，核对响应、解析和展示，避免错误回退到默认值。

### 缺陷整改

> 仅修复 [问题编号、失败步骤和允许范围]。保留能暴露问题的用例和正常对照，确认根因再改动。无法复现时列出环境、输入和事件顺序差异，避免猜测性修补。复跑原用例、对照和受影响路径，按原编号给出修前修后证据、状态和剩余风险。连续两次回交仍失败时缩小复现，核对两次差异、状态归属和验收判据。

查 `FE-ASYNC-001`、`FE-TEST-001`。例如让乙先成功、甲后失败，核对乙的数据、加载态和提示，记录真实完成顺序。

### 重构与回归

> 在 [模块边界] 内重构 [目标]，保留 [公开契约与支持范围]。先固定输入、可见行为、请求和持久副作用，建立相同场景的前后对照。检查空值、键盘操作、失败恢复和依赖方向。出现差异时区分授权变化与回归，未确认的破坏性改动先暂停。给出影响路径、对照结果、回退办法与未测范围。

查 `FE-ARCH-001`、`FE-CMP-002`。例如替换表单组件后，核对按回车仍只提交一次，取消不会提交。

### 发布前检查

> 只读检查 [候选修订、产物、目标环境和发布条件]。核对本次命令、退出码、产物来源和关键路径证据，分列格式、静态、类型、单测、构建、真实浏览器结果。区分实测、转述和未执行项。列出阻断项、解除条件、回退触发点和部署后才可收集的证据。给出各阶段结论，缺证时不要宣称已通过，不执行发布或部署。

查 `FE-GATE-002`、`FE-AGT-001`。例如前一候选的构建通过，本次产物来源仍需核对。

## 从反例推导验收

- 控件只改本地标记就提示“保存成功”时，拒绝写入，检查草稿可恢复且没有成功反馈。再成功保存，重新读取持久结果。
- 失败状态被当成空列表时，先在相同条件下返回空结果，再制造加载失败。比较文案、重试入口及成功后的旧错误清理。
- 只为美观提出换色时，单列建议。若键盘焦点不可见，记录主题、步骤和实际失去定位的控件。
- 检查报告至少写明候选和环境、操作与独立预期、观察结果与证据、状态及下一步。审核默认只读，修复与独立复核分别留证。

<!-- #endregion zh -->

<!-- #region en -->

## Choose a task prompt

Replace the brackets and copy one quote. Supply permitted paths, redacted samples and an isolated environment if available. Identify the authorized edits. Keep other work read-only. If input is missing, report the effect and continue independent checks. The examples below illustrate decisions governed by the project's own contracts.

### Take over an existing project

> Inspect [subproject and user task] at [baseline] in read-only mode. Trace the entry point to state, requests, rendering and tests. Check the lockfile, actual framework versions, browser targets and rendering mode. Cite the components, theme, client and verification commands to reuse. Document both sides of version conflicts and pending decisions. Return a normal path, a recovery path and a first testable change.

See `FE-AGT-002` and `FE-ARCH-001`. Find the script that builds the page when a package and its parent use different tools.

### Design and build a feature

> Implement [goal] for [role] in [allowed modules] within [contract and exclusions]. Define observable success, permissions and a counterexample first. Identify who owns state, confirms writes and handles recovery. Explain tradeoffs, reuse existing clients and components, then implement and test within scope. Flag missing decisions without inventing APIs. Report changed paths, controls, failures, side effects and gaps.

See `FE-CMP-001` and `FE-API-002`. On partial approval, verify individual results and avoid resending successful items.

### Implement a page

> Build [route] from [requirements, design and API contract]. Map each control to an action and visible result. Identify components and theme variables to reuse. Cover loading, ready, empty, failure and recovery. Flag missing endpoints. Never fabricate data or success. Check keyboard access, narrow screens, focus after dismissal and error recovery. Deliver steps, expected and observed results, evidence and limits.

See `FE-AGT-003` and `FE-CMP-002`. Reopen a saved record to check its contents.

### Independent code review

> Review [baseline to candidate diff] and affected callers in read-only mode against [requirements and test scope]. Define independent expectations. Trace controls, invalid input, cleanup and out-of-order responses. Group by cause with stable IDs, rules, line numbers, trigger, expected and actual results, impact and closure criteria. Separate reproductions, static proof, advice and gaps. Provide retest steps when blocked. State coverage even if no findings.

See `FE-AGT-001` and `FE-TEST-002`. Fail an old request after unmount and check for stale error and loading state.

### UI and interaction review

> Review [page and task] in read-only mode using [permitted environment, viewports and inputs]. Record actions, focus, states, feedback and network outcomes. Use the keyboard to open and close a dialog, reset filters, retry after failure and attempt repeated submission. Exercise writes only in approved isolated cases. Identify inert controls, false success, overflow and distracting copy. Report impact, evidence and acceptance steps separately from style preferences. With only screenshots, list untested behavior.

See `FE-A11Y-001`, `FE-UX-001` and `FE-AGT-003`. Find where focus lands if confirmation removes the triggering row.

### API consistency review

> Compare [API contract and version], [frontend callers] and [redacted observations] in read-only mode. Trace fields, optional values, enums, permissions, pagination and errors to rendering or writes. Compare normal, no-content, failure and uncertain timeout outcomes. Record ordering and retry authority. Return a discrepancy table with evidence, impact, owner and retest criteria. Mark mock-only coverage and leave real integration unverified.

See `FE-API-001`, `FE-API-002` and `FE-TS-002`. Trace zero inventory through decoding and rendering to catch an unintended default.

### Fix a defect

> Fix only [issue ID, failing case and permitted scope]. Preserve the failure and a control. Verify the cause before editing. If reproduction fails, report differences in environment, inputs and timing. Rerun the original case, control and affected paths. Report before and after evidence, status and risk by issue ID. After two failed fixes, minimize the case and compare both changes, state ownership and acceptance criteria.

See `FE-ASYNC-001` and `FE-TEST-001`. Complete B first, then fail A. Check B's data, loading state and feedback. Record completion order.

### Refactor and compare

> Refactor [target] inside [module boundary] while preserving [public contracts and support]. Capture inputs, visible behavior, requests and persistent effects before and after. Compare missing values, keyboard actions, recovery and dependency direction. Separate authorized differences from regressions. Pause unapproved breaking changes. Return impacted paths, comparisons, rollback steps and unchecked cases.

See `FE-ARCH-001` and `FE-CMP-002`. Verify that Enter still submits once and Cancel never submits.

### Check release readiness

> Review [candidate, artifacts, environment and release criteria] in read-only mode. Verify provenance, commands, exit codes and key path evidence. Separate format, static checks, types, units, builds and real browsers. Identify observed, reported and untested results. List blockers, closure criteria, rollback triggers and evidence available only after deployment. Give a decision by stage. Withhold unsupported claims. Do not publish or deploy.

See `FE-GATE-002` and `FE-AGT-001`. Check the current artifact even if the previous build passed.

## Turn counterexamples into checks

- Reject a save and check for a recoverable draft and no success feedback. Then save successfully and reload.
- Compare an empty response with a failed request under identical filters. Check the recovery action and removal of stale errors on success.
- Keep color preferences separate from a focus indicator that disappears. Record the theme, steps and affected control.
- Record candidate, environment, action, independent expectation, observations, evidence, status and next step. Keep reviews read-only by default. Separate fix evidence from independent retests.

<!-- #endregion en -->
