---
id: FE-UX-001
titleZh: 可恢复错误应尽量保留必要上下文并提供恢复入口
titleEn: Preserve essential context and provide a recovery entry on recoverable errors
summaryEn: Keep active user query/selection context after transient or recoverable failures, distinguish empty results from request failures, offer an explicit retry action, and clear errors upon recovery.
level: 推荐
chapter: '13'
domain: UX
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
  phases:
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
    - html
    - css
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 数据检索、详情加载与表单提交的可恢复错误反馈
    - 空结果状态与错误状态区分
sources:
  - key: rfc-9110-http-semantics
    basis: 'RFC 9110 §15.5.2、§15.5.4、§15.5.5、§15.5.11 分别说明认证、拒绝、未找到和资源已不再可用的语义。'
    boundary: '404 未说明缺失持续多久，也可能是服务端不愿披露资源存在。用户能否申请权限或查看列表由业务决定。'
  - key: lx-engineering-policy
    basis: '凌霄版交互可靠性建议：在瞬时网络抖动、服务端 5xx 或可重试读取失败场景下，保留用户当前输入与选择上下文并提供显式重试入口，可显著降低用户重复劳动与误判。'
    boundary: '本条为【推荐】级工程实践，须结合业务幂等性与安全策略判断是否允许自动/手动重试以及是否保留敏感输入。'
verification:
  methods:
    - unit
    - browser
    - manual
  coverage: partial
  coverageSummary: '单元测试与 Playwright E2E 验证 Rule Explorer 在详情加载失败时保留搜索词、筛选条件与选中规则，提供重试按钮且重试成功后清除错误，并区分空结果与请求失败；具体业务的重试安全与隐私保留策略需人工评审。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/async-controller.test.ts
    - tests/e2e/rule-explorer.real.spec.ts
    - tests/e2e/rule-explorer.async.spec.ts
  manualReviewPoints:
    - 确认请求失败不会清空用户已输入的搜索关键词、筛选条件或表单草稿
    - 确认空结果文案与请求失败文案、恢复动作明确分离（空结果提供清空/放宽条件，失败提供重试）
    - 确认不可重试或涉及凭据/敏感字段的场景未盲目保留敏感值或暴露危险重试按钮
exceptions:
  allowed: true
  summary: '当错误不可重试、写操作非幂等或输入包含敏感凭据时，不应提供盲目重试或继续在界面保留敏感内容。'
  conditions:
    - '认证失效（401）或权限不足（403）应引导重新认证或申请权限，而非反复原样重试失败接口'
    - '资源未找到（404）或不再可用（410）时按契约引导回到有权访问的目录，不能单凭 404 判断永久删除'
    - '支付扣款、发券等非幂等写请求结果不明时，不得提供无幂等键保护的盲重试按钮'
    - '密码、一次性验证码（OTP）、银行卡安全码等敏感输入在失败后按安全要求不应明文留存或持久化'
  approvalAndVerification: '采用例外时需在交互设计或接口契约中明确错误码分类（可重试与不可重试），并通过浏览器测试核对对应分支提示。'
relatedRules:
  - FE-HTML-001
  - FE-API-001
  - FE-ASYNC-001
  - FE-A11Y-002
  - FE-API-005
  - FE-UX-008
  - FE-A11Y-001
  - FE-A11Y-003
  - FE-UX-002
keywords:
  zh:
    - 错误恢复
    - 保留上下文
    - 重试入口
    - 空状态区分
    - 交互体验
    - 筛选条件丢了
    - 报错清空
    - 重试没反应
  en:
    - error recovery
    - preserve context
    - retry action
    - empty state
    - user experience
---

## 正文规定

1. 当页面在加载索引、详情或提交可重试操作时发生**可恢复错误**（如网络中断、超时、临时 HTTP `500` / `503`）：
   - **保留当前必要上下文**：保留用户已输入的关键词、激活的筛选条件以及正在尝试查看的目标标识，不因一次加载失败而整页重置或丢弃用户输入；
   - **提供清晰的恢复入口**：在错误提示区域直接提供可点击且支持键盘操作的“重试”按钮（并声明 `type="button"`），无需用户刷新整个浏览器页面；
   - **重试成功后彻底消除错误态**：恢复成功后必须清除错误提示与错误样式，展示最新有效内容。
2. **明确区分“没有匹配结果”与“请求失败”**：
   - 无匹配结果时，告知用户当前条件没有命中条目，并提供“清空筛选条件”等调整入口；
   - 请求失败时，明确说明发生了加载错误（区分网络/HTTP/响应体/数据异常的简明原因），并提供“重试”入口；不得在请求失败时误报“暂无数据”。

**先分清初次失败和刷新失败。** 同一权限及查询下刷新失败，若允许沿用旧数据，明确标出上次成功时间、失败提示和重试入口。查询或身份已变时，撤下不再适用的结果，尤其不能沿用上一账号的数据。

## 原因与典型错误后果

前端页面若把所有异常都处理成“清空全部状态并显示暂无数据”，或报错后把用户刚输入的查询词与筛选条件全部抹掉，会带来明显体验与认知障碍：

- 用户误以为目标规则或业务数据真的不存在，而非服务暂时不可用；
- 网络短暂抖动后用户被迫反复重新输入筛选条件或手工刷新整页；
- 重试成功后旧的红色错误条依然残留在界面上，导致用户无法判断当前数据是否可信。

## 正例

下例是目标形态，简化了 `examples/rule-explorer/src/view.ts` 与 `examples/rule-explorer/src/controller.ts` 的恢复逻辑，省略错误容器复用及样式处理。注意字段名与现样板不同：现样板 `ExplorerErrorState` 只有 `message`，且其来源包含原始 `error.message`，公开性未由类型保证；接入本例前须先在适配层产出只含公开文案的 `publicMessage` 并同步类型，不能照抄字段名指望直接编译通过。重试真实调用 `controller.retrySelectedRule()`，并对未预期拒绝挂载实际兜底处理；完整运行验证见 `tests/unit/async-controller.test.ts` 与 `tests/e2e/rule-explorer.async.spec.ts`：

```ts
// 本例自带最小类型，字段与现样板对齐时在适配层转换（见上文说明）
interface ExplorerState {
  query: string;
  levelFilter: string;
  selectedRuleId: string | null;
  detailError: { publicMessage?: string } | null;
}
interface RuleExplorerController {
  retrySelectedRule(): Promise<void>;
  getState(): ExplorerState;
  clearFilters(): void;
}

// 1. 详情加载失败分支：保留 state.query、state.levelFilter 与 state.selectedRuleId，提供可键盘触发的重试按钮
function renderDetailErrorPanel(
  container: HTMLElement,
  state: ExplorerState,
  controller: RuleExplorerController,
  detailHeading: HTMLElement,
  onUnexpectedError: (error: unknown, context: string) => void
): void {
  if (state.detailError === null) {
    container.hidden = true;
    container.replaceChildren();
    return;
  }

  container.hidden = false;
  const message = document.createElement('p');
  // 只用向用户公开的文案（与 FE-UX-002/FE-UX-008 的 publicMessage 口径一致），不拼接原始错误信息
  message.textContent = `加载规则详情失败：${state.detailError.publicMessage ?? '请稍后重试'}`;

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.textContent = '重试加载当前规则';
  retryBtn.addEventListener('click', () => {
    // 焦点意图：重试期间用户没把焦点移走才接续。等待中用户主动移焦或点到别处，
    // 意图取消，异步完成时不得抢回（见 FE-A11Y-001）。
    let focusIntent = true;
    const cancelIntent = (event: Event): void => {
      if (event.target !== retryBtn) focusIntent = false;
    };
    document.addEventListener('focusin', cancelIntent);
    document.addEventListener('pointerdown', cancelIntent);
    controller
      .retrySelectedRule()
      .then(() => {
        if (!focusIntent) return;
        if (controller.getState().detailError === null) {
          // 重试成功、错误区消失：接续到 tabindex="-1" 的详情标题
          detailHeading.focus();
        } else {
          // 重试再失败：错误区已重渲染、旧按钮被移除，把焦点接续到新重试按钮，
          // 不要让焦点随被移除的按钮落回 body。
          const nextRetry = container.querySelector('button');
          if (nextRetry instanceof HTMLButtonElement) nextRetry.focus();
        }
      })
      .catch((error: unknown) => {
        onUnexpectedError(error, 'retry-detail');
      })
      .finally(() => {
        document.removeEventListener('focusin', cancelIntent);
        document.removeEventListener('pointerdown', cancelIntent);
      });
  });

  container.replaceChildren(message, retryBtn);
}

// 2. 空结果分支独立处理：仅当索引正常且 filteredRules 为空时展示，提供重置筛选入口
function renderEmptyFilterResult(
  container: HTMLElement,
  controller: RuleExplorerController,
  searchInput: HTMLInputElement
): void {
  const hint = document.createElement('p');
  hint.textContent = '未找到符合当前检索与筛选条件的规则';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = '清空筛选并恢复列表';
  resetBtn.addEventListener('click', () => {
    controller.clearFilters();
    // 仅因用户刚激活此按钮、且该按钮随空结果区消失，才把焦点接续到搜索框；
    // 程序化清空筛选不得无条件抢占焦点（见 FE-A11Y-001）。
    searchInput.focus();
  });

  container.replaceChildren(hint, resetBtn);
}
```

## 反例

```ts
// 违规：详情加载失败时清空搜索框与已选状态，并把故障伪装成“无结果”
catch {
  state.query = '';
  state.levelFilter = 'ALL';
  state.selectedRuleId = null;
  state.rules = [];
  renderMessage('暂无符合条件的规则');
}
```

## 例外与不适用条件

- 认证挑战（`401`）与拒绝访问（`403`）分流处理，见 `FE-API-005`。`404` 可能是资源未找到或服务端不愿披露，不能断言永久删除。`410` 表示资源已不再可用且情况很可能是永久性的。按权限和契约选择返回列表等路径。
- 未具备幂等键保障的资金/提交类写接口，发生超时或未知响应时不应提供一键盲重试，需先核查操作结果。
- 密码、短信验证码、私钥等敏感输入字段按安全约束在校验失败后可主动清空，不应为了保留上下文而明文残留或写入本地存储。

## 检查方式与覆盖边界

从已有数据刷新到失败，再重试得到合法空数组。确认旧行、旧总数与错误一起清除，输入仍在，用户能重置条件。若等待时移走焦点，恢复完成后留在用户选择的位置。

- **单元测试与浏览器测试（`unit` + `browser`）**：`tests/unit/async-controller.test.ts` 与 `tests/e2e/rule-explorer.async.spec.ts` 注入失败响应，验证搜索词、筛选条件与选中规则未丢失、点击或键盘触发重试会真实重发请求、重试成功后错误态被清除；`tests/e2e/rule-explorer.real.spec.ts` 验证空结果与错误状态文案及恢复入口清晰区分。
- **人工评审边界（`manual`）**：静态工具无法判断某类接口错误是否适宜重试或某字段是否敏感，需在需求与代码评审中逐项确认。
