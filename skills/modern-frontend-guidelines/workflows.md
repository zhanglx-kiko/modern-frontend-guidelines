# 前端任务提示词 / Frontend task prompts

离线使用先查 [SKILL.md](./SKILL.md) 的任务分级与路由。命中文件、下载、导出、跨请求、共享状态、并发、乱序、竞态、非幂等、回执、权限、安全、支付或持久写入任一信号时直接判 T3，不得降为 T2，即使表面只是请求或界面变化。按[门禁字典](./references/11-gate-dictionary.md)中的任务信号打开单条规则卡，需要正反例或依据时仅提取切片中的对应条款。卡片标记**必读正文**时，必须在 Skill 根目录运行 `node scripts/lookup.mjs --spec <ID>` 提取该条正文规定后再行动或审核。以下中文和英文提示词任选一组。

For offline use, start with task tiers and routing in [SKILL.md](./SKILL.md). Any file, download, export, cross-request or shared state, concurrency, out-of-order behavior, race, non-idempotent write, uncertain receipt, permission, security, payment, or persistent write signal requires T3 and must never downgrade to T2, even when the visible change looks like a request or UI change. Search task signals in the [dictionary](./references/11-gate-dictionary.md) and open matching single-rule cards first. When a card marks **必读正文**, run `node scripts/lookup.mjs --spec <ID>` from the skill directory and extract that bounded specification before acting or reviewing. Extract only the linked rule for examples or evidence. English prompts follow the Chinese set.

<!-- #region zh -->

## 按任务选提示词

替换方括号，复制对应的引文。附上允许读取的项目路径、脱敏样本和可用的隔离环境。明确授权的改动范围，未授权的部分保持只读。缺少材料时说明影响，继续能独立核实的部分。开始时按 SKILL.md 的 T0–T3 选最低充分验证等级，只执行与影响链路相关的检查。下列业务场景只作示例，以实际项目契约为准。

### 接手既有项目

> 只读接手 [子项目和用户任务]，以 [基线] 为准。从入口跟到状态、请求、渲染和测试，核对锁文件、框架实际版本、浏览器目标与渲染模式。列出可复用的组件、主题、客户端和验证命令，给出路径依据。版本冲突时保留两方证据，标明哪些选择需确认。输出一条正常路径、一条失败恢复路径和第一处可验证的改动建议。

查 `FE-AGT-002`、`FE-ARCH-001`。例如仓库根和子包使用不同工具时，先找真正构建该页面的脚本。

**可复制实例** · `FE-ARCH-003` · `FE-AGT-005`

> 只读接手 [库存子包]，目标是在不改调拨页的前提下给库存列表增加仓库筛选。按 [路由、接口样本、锁文件] 找已有选择器与查询客户端，输出入口图、最小改动范围和回归表。若地址与缓存各存一份筛选值，先列冲突。验收要能解释刷新、后退和调拨页各会请求哪个仓库。

### 新功能与方案设计

> 在 [允许修改的模块] 为 [角色] 实现 [目标]，遵循 [业务契约和排除项]。先写可观察的成功条件、权限边界和一个反例，确定谁拥有状态、谁裁决写入、失败后如何恢复。复用现有组件和客户端，说明方案取舍后在授权范围内实现并测试。关键业务决定缺失时列出待确认项，勿编造接口。交付变更路径、正常与失败用例、真实副作用及未验证项。

查 `FE-CMP-001`、`FE-API-002`。例如批量批准部分失败时，核对每项结果和剩余选择，避免重发已成功项。

**可复制实例** · `FE-API-003` · `FE-API-006` · `FE-UX-005`

> 按 [订单列表契约、审批权限、隔离样本] 只改订单页与测试，实现搜索、分页和批量批准。换条件回首页，旧响应迟到不能改结果。让 A 批准、B 冲突、C 回执丢失，按 ID 分别回查，不重发成功项或未知项。交付变更和逐项证据。缺查询能力时将 C 留在待核实状态。

### 页面实现

> 根据 [页面需求、设计和接口契约] 在 [路由] 实现页面。把每个操作映射到真实动作与可见结果，列出复用的组件和样式变量。数据区覆盖加载、正常、空、失败和恢复。接口缺失请标记阻塞，禁止用假成功或假数据填补。检查键盘、窄屏、关闭弹窗后的焦点和错误恢复。交付操作步骤、预期与实测差异、证据和限制。

查 `FE-AGT-003`、`FE-CMP-002`。例如保存后重新打开记录，核实内容，单看提示无法确认写入。

**可复制实例** · `FE-CMP-004` · `FE-UX-002` · `FE-TEST-004`

> 依据 [客户字段、创建与更新接口、并发版本]，只改 [实际表单路径] 及测试。新增不带旧 ID，编辑保留版本。切换客户时隔离草稿，校验失败聚焦首错，拒绝后保留可重填值。用回车加点击验证一次写入，重开回读 ID 与字段。输出两条路径和拒绝证据，超时先查结果。

### 代码独立审核

> 只读审核 [基线到候选的差异] 和受影响调用方，依据 [需求和测试范围] 独立写出预期。所有方括号占位符须先替换为实际路径、接口、样本和环境，不得直接把占位符当作执行授权。沿真实入口检查正常对照、非法输入、资源清理和异步乱序。按根因编号，列规则、文件行号、触发条件、实际与预期、影响和关闭条件。分清实测缺陷、静态可证问题、建议和缺证。无法运行时列复验步骤，无发现时说明覆盖范围。不要修改代码。

查 `FE-AGT-001`、`FE-TEST-002`。例如组件卸载后让旧请求失败，核实错误和加载标记均未回写。

**可复制实例** · `FE-AGT-006` · `FE-PERF-003`

> 只读检查 [面板差异、入口和销毁契约]。从列表与详情各开关两次，核对监听、旧请求和对象 URL 的归属。输出按根因编号的证据，要求关闭后零回写、重开只响应一次。没有运行环境时仅给静态结论和复验步骤，不代为修复。

### UI 与交互审核

> 只读审核 [页面和关键任务]，使用 [允许的环境、视口和输入方式]。逐项记录操作、焦点、状态、可见反馈、网络结果。试键盘开关弹窗、清空筛选、弱网失败后重试和连续提交。写入仅限已授权的隔离用例。查无效控件、虚假成功、整页溢出和干扰任务的文案。按影响输出复现路径、证据及验收条件，另列审美建议。只有截图时列出仍需操作验证的分支。

查 `FE-A11Y-001`、`FE-UX-001`、`FE-AGT-003`。例如弹窗确认后触发行消失，检查焦点是否落到下一处合理操作。

**可复制实例** · `FE-AGT-004` · `FE-A11Y-008` · `FE-UX-003`

> 只读审核 [AI 生成的报表页、授权样本和支持视口]。用键盘筛选、开关抽屉并导出。比对真实文件与所选行，拒绝时不得出现成功提示。交付焦点轨迹、文件内容核验和缺陷编号。无法取得文件时列缺证，区分操作受阻、无障碍要求和卡片风格建议。

### 接口一致性审核

> 只读对照 [接口版本或契约]、[前端调用路径] 与 [脱敏实录]。逐字段列请求、响应、空值、枚举、权限、分页和异常映射，追到最终显示或写入。比较正常、无内容、错误和超时后结果未知的处理。注明请求次序、重试依据和证据出处。输出差异表、影响、修复责任与复验条件。仅有 Mock 时单列未联调范围，禁止据此认定服务端行为。

查 `FE-API-001`、`FE-API-002`、`FE-TS-002`。例如库存是 0 时，核对响应、解析和展示，避免错误回退到默认值。

**可复制实例** · `FE-API-004` · `FE-API-005`

> 只读对照 [库存页调用、服务端字段定义与脱敏回执]。追踪库存 0、缺失、未知状态和高精度金额，分别验证未登录和无权限。交付字段差异、显示后果与责任方。只有模拟值时列出缺少的实录。验收要求单位、枚举和可提交值逐项一致。

### 缺陷整改

> 仅修复 [问题编号、失败步骤和允许范围]。保留能暴露问题的用例和正常对照，确认根因再改动。无法复现时列出环境、输入和事件顺序差异，避免猜测性修补。复跑原用例、对照和受影响路径，按原编号给出修前修后证据、状态和剩余风险。连续两次回交仍失败时缩小复现，核对两次差异、状态归属和验收判据。

查 `FE-ASYNC-001`、`FE-TEST-001`。例如让乙先成功、甲后失败，核对乙的数据、加载态和提示，记录真实完成顺序。

**可复制实例** · `FE-API-002` · `FE-TEST-004`

> 仅修 [订单编辑器和测试] 中的竞态与重复提交，依据 [失败顺序、幂等契约] 先留反例。让甲读晚于乙返回，再用回车和点击同时提交乙。核对乙的输入、错误和在途标记，按操作号只产生一次写入。回执丢失先核实。交付修前修后证据及正常对照。

### 重构与回归

> 在 [模块边界] 内重构 [目标]，保留 [公开契约与支持范围]。先固定输入、可见行为、请求和持久副作用，建立相同场景的前后对照。检查空值、键盘操作、失败恢复和依赖方向。出现差异时区分授权变化与回归，未确认的破坏性改动先暂停。给出影响路径、对照结果、回退办法与未测范围。

查 `FE-ARCH-001`、`FE-CMP-002`。例如替换表单组件后，核对按回车仍只提交一次，取消不会提交。

**可复制实例** · `FE-CSS-004` · `FE-A11Y-007` · `FE-ARCH-004`

> 按 [既有桌面流程、长译文、移动视口] 只改采购单布局和测试。保留桌面键盘顺序，窄屏逐项触达末列、数量与提交。软键盘弹出后验证首错可见。禁止整页裁剪。输出前后对照与回退方式，缺真机时分列模拟结果和待测设备。

### 发布前检查

> 只读检查 [候选修订、产物、目标环境和发布条件]。核对本次命令、退出码、产物来源和关键路径证据，按候选影响分别核实适用的发布门禁及其结果。区分实测、转述和未执行项。列出阻断项、解除条件、回退触发点和部署后才可收集的证据。给出各阶段结论，缺证时不要宣称已通过，不执行发布或部署。

查 `FE-GATE-002`、`FE-AGT-001`。例如前一候选的构建通过，本次产物来源仍需核对。

**可复制实例** · `FE-GATE-003` · `FE-AGT-006`

> 只读复核 [候选、构建标识、必测浏览器、门禁记录]，禁止发布。查用例发现与实际执行、跳过、重试、分片和旧产物。抽查拒绝与回读。缺一个必测环境就标出受影响的验收阶段和补证办法。输出逐项结论，可发布判断只依据该候选的必要条件。

### 记录强制规则例外

> 为 [规则 ID 和版本] 记录 [具体偏离]。列出业务原因、受影响模块和用户范围、替代控制、残余风险、批准人和依据、生效与到期/复查日期、撤销条件、验证证据、责任人及未完成事项。先核对该规则是否允许例外及项目审批流程。未批准前标为待批准，不得描述为已接受风险。依 `FE-AGT-001` 如实记录验证状态。

## 从反例推导验收

- 控件只改本地标记就提示“保存成功”时，拒绝写入，检查草稿可恢复且没有成功反馈。再成功保存，重新读取持久结果。
- 失败状态被当成空列表时，先在相同条件下返回空结果，再制造加载失败。比较文案、重试入口及成功后的旧错误清理。
- 只为美观提出换色时，单列建议。若键盘焦点不可见，记录主题、步骤和实际失去定位的控件。
- 检查报告至少写明候选和环境、操作与独立预期、观察结果与证据、状态及下一步。审核默认只读，修复与独立复核分别留证。

<!-- #endregion zh -->

<!-- #region en -->

## Choose a task prompt

Replace the brackets and copy one quote. Supply permitted paths, redacted samples and an isolated environment if available. Identify the authorized edits. Keep other work read-only. If input is missing, report the effect and continue independent checks. Select the lowest sufficient T0–T3 verification tier from SKILL.md and run checks for affected paths. The examples below illustrate decisions governed by the project's own contracts.

### Take over an existing project

> Inspect [subproject and user task] at [baseline] in read-only mode. Trace the entry point to state, requests, rendering and tests. Check the lockfile, actual framework versions, browser targets and rendering mode. Cite the components, theme, client and verification commands to reuse. Document both sides of version conflicts and pending decisions. Return a normal path, a recovery path and a first testable change.

See `FE-AGT-002` and `FE-ARCH-001`. Find the script that builds the page when a package and its parent use different tools.

**Worked prompt** · `FE-ARCH-003` · `FE-AGT-005`

> Inspect [inventory package] read-only before adding a warehouse filter. Use [route, API sample, lockfile] to locate the selector and query client. Return an entry map, focused change and regression table. Flag conflicts between URL and cache. Predict the warehouse queried on refresh, Back and the untouched transfer page.

### Design and build a feature

> Implement [goal] for [role] in [allowed modules] within [contract and exclusions]. Define observable success, permissions and a counterexample first. Identify who owns state, confirms writes and handles recovery. Explain tradeoffs, reuse existing clients and components, then implement and test within scope. Flag missing decisions without inventing APIs. Report changed paths, controls, failures, side effects and gaps.

See `FE-CMP-001` and `FE-API-002`. On partial approval, verify individual results and avoid resending successful items.

**Worked prompt** · `FE-API-003` · `FE-API-006` · `FE-UX-005`

> Using [order contract, permissions, isolated records], change only the orders page and tests. Add search, paging and bulk approval. Reset paging on filter changes and reject stale results. Approve A, conflict on B and lose C’s receipt. Return changes and per-ID evidence. Never replay A or C. Keep C unresolved if no lookup exists.

### Implement a page

> Build [route] from [requirements, design and API contract]. Map each control to an action and visible result. Identify components and theme variables to reuse. Cover loading, ready, empty, failure and recovery. Flag missing endpoints. Never fabricate data or success. Check keyboard access, narrow screens, focus after dismissal and error recovery. Deliver steps, expected and observed results, evidence and limits.

See `FE-AGT-003` and `FE-CMP-002`. Reopen a saved record to check its contents.

**Worked prompt** · `FE-CMP-004` · `FE-UX-002` · `FE-TEST-004`

> Use [customer fields, create/update APIs, version contract]. Edit only the shared form and tests. Omit the previous ID on create, preserve the version on edit and isolate drafts. Focus the first error. Retain safe fields on rejection. Combine Enter and click, verify one write and reopen by ID. Report both paths and rejection evidence. Reconcile timeouts first.

### Independent code review

> Review [baseline to candidate diff] and affected callers in read-only mode against [requirements and test scope]. Define independent expectations. Trace controls, invalid input, cleanup and out-of-order responses. Group by cause with stable IDs, rules, line numbers, trigger, expected and actual results, impact and closure criteria. Separate reproductions, static proof, advice and gaps. Provide retest steps when blocked. State coverage even if no findings.

See `FE-AGT-001` and `FE-TEST-002`. Fail an old request after unmount and check for stale error and loading state.

**Worked prompt** · `FE-AGT-006` · `FE-PERF-003`

> Review [panel diff, entry points, disposal contract] read-only. Open and close twice from list and detail. Trace listeners, late requests and object URLs. Report causes and evidence. Require no writes after close and one reaction on reopen. Without a runtime, give static findings and retest steps only.

### UI and interaction review

> Review [page and task] in read-only mode using [permitted environment, viewports and inputs]. Record actions, focus, states, feedback and network outcomes. Use the keyboard to open and close a dialog, reset filters, retry after failure and attempt repeated submission. Exercise writes only in approved isolated cases. Identify inert controls, false success, overflow and distracting copy. Report impact, evidence and acceptance steps separately from style preferences. With only screenshots, list untested behavior.

See `FE-A11Y-001`, `FE-UX-001` and `FE-AGT-003`. Find where focus lands if confirmation removes the triggering row.

**Worked prompt** · `FE-AGT-004` · `FE-A11Y-008` · `FE-UX-003`

> Review [AI report page, approved samples, supported widths] read-only. Filter by keyboard, toggle the drawer and export. Compare file contents to selected rows and reject false success on refusal. Return the focus trace, file evidence and issue IDs. Flag unavailable files and separate blocked tasks, accessibility requirements and card preferences.

### API consistency review

> Compare [API contract and version], [frontend callers] and [redacted observations] in read-only mode. Trace fields, optional values, enums, permissions, pagination and errors to rendering or writes. Compare normal, no-content, failure and uncertain timeout outcomes. Record ordering and retry authority. Return a discrepancy table with evidence, impact, owner and retest criteria. Mark mock-only coverage and leave real integration unverified.

See `FE-API-001`, `FE-API-002` and `FE-TS-002`. Trace zero inventory through decoding and rendering to catch an unintended default.

**Worked prompt** · `FE-API-004` · `FE-API-005`

> Compare [stock callers, server schema, redacted receipts] read-only. Trace zero, absent stock, unknown states and precise amounts. Distinguish unauthenticated and denied access. Return field mismatches, consequences and owners. List missing real responses for mock-only cases. Check units, enums and submittable values individually.

### Fix a defect

> Fix only [issue ID, failing case and permitted scope]. Preserve the failure and a control. Verify the cause before editing. If reproduction fails, report differences in environment, inputs and timing. Rerun the original case, control and affected paths. Report before and after evidence, status and risk by issue ID. After two failed fixes, minimize the case and compare both changes, state ownership and acceptance criteria.

See `FE-ASYNC-001` and `FE-TEST-001`. Complete B first, then fail A. Check B's data, loading state and feedback. Record completion order.

**Worked prompt** · `FE-API-002` · `FE-TEST-004`

> Fix races and double submits only in [order editor and tests]. Preserve [failure order and idempotency contract]. Return A after B, then combine Enter and click on B. Check B’s fields, errors and pending state, with one write per operation. Reconcile lost receipts. Report before/after evidence and a control.

### Refactor and compare

> Refactor [target] inside [module boundary] while preserving [public contracts and support]. Capture inputs, visible behavior, requests and persistent effects before and after. Compare missing values, keyboard actions, recovery and dependency direction. Separate authorized differences from regressions. Pause unapproved breaking changes. Return impacted paths, comparisons, rollback steps and unchecked cases.

See `FE-ARCH-001` and `FE-CMP-002`. Verify that Enter still submits once and Cancel never submits.

**Worked prompt** · `FE-CSS-004` · `FE-A11Y-007` · `FE-ARCH-004`

> Adapt only the purchase layout and tests using [desktop flow, translations, mobile sizes]. Preserve desktop keyboard order. Reach the last column, quantity and submit at narrow widths. Check the first error with the soft keyboard open. Avoid page clipping. Return comparisons and rollback steps. Separate emulation from missing device evidence.

### Check release readiness

> Review [candidate, artifacts, environment and release criteria] in read-only mode. Verify provenance, commands, exit codes and key path evidence. Report each applicable release check for the affected paths. Identify observed, reported and untested results. List blockers, closure criteria, rollback triggers and evidence available only after deployment. Give a decision by stage. Withhold unsupported claims. Do not publish or deploy.

See `FE-GATE-002` and `FE-AGT-001`. Check the current artifact even if the previous build passed.

**Worked prompt** · `FE-GATE-003` · `FE-AGT-006`

> Check [candidate, build ID, required browsers, gate records] read-only. Do not release. Compare discovery with runs, skips, retries, shards and stale builds. Sample rejection and read-back. For a missing required environment identify the affected stage and evidence needed. Return separate decisions against that candidate’s required conditions.

### Record a mandatory-rule exception

> Record [specific deviation] from [rule ID and version]. State the business reason, affected modules and users, compensating controls, residual risk, approver and authority, effective and expiry/review dates, revocation condition, verification evidence, owner and open work. Check whether the rule permits an exception and follow the project approval process. Mark it pending until approved. Do not describe an unapproved deviation as accepted risk. Follow `FE-AGT-001` when reporting verification status.

## Turn counterexamples into checks

- Reject a save and check for a recoverable draft and no success feedback. Then save successfully and reload.
- Compare an empty response with a failed request under identical filters. Check the recovery action and removal of stale errors on success.
- Keep color preferences separate from a focus indicator that disappears. Record the theme, steps and affected control.
- Record candidate, environment, action, independent expectation, observations, evidence, status and next step. Keep reviews read-only by default. Separate fix evidence from independent retests.

<!-- #endregion en -->
