---
id: FE-CMP-007
titleZh: 乐观更新的回滚与冲突须显式呈现并由用户抉择
titleEn: Surface optimistic rollback and conflicts for the user to resolve instead of silently reverting
summaryEn: Mark optimistic values as pending, roll back only your own fields while preserving user input, and present version conflicts as an explicit choice.
level: 推荐
chapter: '06'
domain: CMP
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 两人同时改同一条记录，一方保存时发现版本已被对方推进
    - 列表里改名、改状态先上屏，服务端拒绝后界面要退回且不能吞掉用户新输入
sources:
  - key: react-optimistic-view
    basis: React useOptimistic 支持在 Action 期间从基础状态叠加临时更新派生乐观视图，Action 结束后自动回退，说明乐观值应是叠加在确认值之上的临时层而非改写确认值本身。
    boundary: useOptimistic 的自动回退不处理版本冲突的呈现与抉择；冲突如何摆给用户、保留哪一版，是本条的工程要求，不是框架行为。
  - key: rfc-9110-http-semantics
    basis: 'RFC 9110 §15.5.10 的 409 表示请求与目标资源当前状态冲突，§15.5.13 的 412 表示 If-Match 等前置条件不成立，两者都说明客户端所依据的版本已经过期。'
    boundary: 状态码不携带合并策略；冲突响应里是否带服务端当前值与新版本号，由接口契约约定。
  - key: lx-engineering-policy
    basis: 回滚只撤自己改的字段，保留回滚期间用户新输入的草稿与焦点位置；同字段冲突必须让用户在「我的版本 / 对方版本」之间显式抉择，禁止自动后写覆盖；回滚与冲突都要有可感知的提示，不能只靠颜色变化。
    boundary: 低后果、可逆的开关类操作可以简化为自动退回加一句提示；实时协同编辑的自动合并（如 CRDT）不在本条范围。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未自动验证冲突呈现与回滚保留输入，须在目标应用用双账号并发改同一记录实测。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 甲乙同改一字段，乙先保存成功，甲保存收到冲突后能看到自己的值与乙的值，并能分别选择保留哪一版
    - 乐观值被拒绝回滚时，用户在等待期间新输入的内容与焦点不丢失
    - 仅用键盘与读屏走一遍回滚与冲突提示，确认不靠颜色也能感知发生了什么
    - 核对冲突弹窗打开时焦点移入、关闭后还焦到触发处，关掉后仍有常驻入口可重新进入抉择；aria-live 区域在播报前已存在于 DOM
exceptions:
  allowed: true
  summary: 点赞、收藏这类低后果可逆操作可自动退回并提示，不必弹冲突抉择。
  conditions:
    - 字段可安全自动合并（如互不重叠的集合增删）时可按契约自动合并，但合并结果须可见、可追溯
    - 实时协同编辑已用 CRDT 等机制自动收敛的，不再叠加本条的抉择界面
  approvalAndVerification: 哪些字段允许自动合并须逐项评审并写进契约，评审时给出同字段并发的反例验证。
relatedRules:
  - FE-CMP-004
  - FE-CMP-005
  - FE-CMP-006
  - FE-UX-001
  - FE-API-002
  - FE-ASYNC-001
  - FE-A11Y-002
  - FE-A11Y-001
keywords:
  zh:
    - 乐观更新回滚
    - 版本冲突
    - 冲突呈现
    - 保留我的修改
    - 并发编辑
    - 保存冲突
    - 别人改过了
    - 回滚把输入弄没了
  en:
    - optimistic rollback
    - version conflict
    - conflict resolution UI
    - keep my changes
    - concurrent editing
---

## 正文规定

FE-CMP-006 讲的是状态机：确认值与待确认意图分开、拒绝只撤自己的操作、结果未知先核对。本条接着讲用户看得见的那一半——回滚和冲突发生时，界面怎么交代、怎么让用户抉择。最伤人的不是保存失败，而是界面悄悄把值改回去，用户还以为自己改成功了，过两天才发现数据是旧的。

1. **乐观值要看得出是「还没确认」。** 待确认的值在界面上应有可感知的标记，比如行尾的「同步中」小字、轻微的视觉区分；不能只靠颜色深浅，读屏用户也要能听到状态。标记不是装饰：它是在提前告诉用户「这个值还可能退回去」，真退回时才不意外。确认成功后标记消失，不要长期挂着。「同步中」标记须能被读屏感知（如进入控件的可访问描述），只在视觉上出现一行小字不等于播报。
2. **回滚只退自己那份。** 服务端明确拒绝时，只把本次操作改的字段退回确认值；等待期间用户在别的字段、甚至同一输入框里新敲的内容是草稿，不属于本次操作，不能跟着一起消失（草稿归属见 FE-CMP-004）。回滚后给一句明确提示，说明哪项没保存成功、为什么；提示用 `aria-live` 播报，但不要抢焦点——用户可能正在下一行打字。live region 须在播报前就已存在于 DOM（临时插入的区域常常播不出来），默认用 `polite`，只有会阻断当前任务的失败才考虑 `assertive`（状态消息的通用口径见 `FE-A11Y-002`）。焦点原本在被回滚的控件上时，把焦点留在原地并让用户能直接改完重提。
3. **冲突不是失败，是要用户拍板。** 收到 409/412 或等效的版本冲突响应时，说明别人先改了同一份数据。这时不能自动重试覆盖（那是把对方的修改无声抹掉），也不能直接把用户的值丢掉。界面应把三样东西摆出来：你改成的值、服务端现在的值、（有条件时）你动手之前的原值，并给出明确选项——保留我的（以服务端新版本为基线重新提交）、用对方的（放弃我的修改）、逐字段挑（多字段时）。用户选之前，他的修改以草稿形式保留，关掉弹窗不等于放弃：弹窗打开时焦点移入弹窗，关闭后还焦到打开前的触发处（弹窗焦点口径见 `FE-A11Y-001`）；关掉后界面须留常驻入口（如行尾「待处理冲突」标记/按钮）让用户重新进入抉择，状态仍是冲突时不能无处可点。冲突响应最好带服务端当前值与新版本号，省得前端再查一次；契约没带时，前端重新拉取后再呈现，拉取期间保留用户草稿。
4. **同一对象上的乐观操作要排队或串行。** 用户连改两次同一字段，前一次还没确认，后一次的基线版本就已经不可靠。简单做法是同一对象同时只允许一个待确认操作，后续修改先攒成草稿；确需并发时，每次提交带基线版本，冲突按第 3 条呈现。临时 ID 的新建条目被确认后换成正式 ID，排队中引用临时 ID 的后续操作要跟着改指向，不能发到一个不存在的 ID 上。
5. **结果未知不许伪装成回滚。** 超时、断网这类没拿到结论的情况，按 FE-CMP-006 标记待核对，界面文案是「结果确认中」，不是「保存失败已退回」。先把值退回去再查证出其实已保存，用户会再改一遍，冲突就是这么人为制造出来的。

## 原因与典型错误后果

整表快照回滚是最常见的事故：甲改名被拒，界面恢复到操作前的整份列表，乙刚保存成功的新名字也跟着变回旧的，乙刷新后发现又好了，两个人开始怀疑系统。冲突自动后写覆盖更安静也更危险：甲乙同改标题，甲的提交晚到一秒，乙的修改无声消失，事后谁都说不清。还有一种是回滚时把输入框清空——用户改了一长段说明，保存被拒，界面退回旧值且草稿没了，他只能凭记忆重打。

## 正例

单字段的冲突裁决（确认值、待确认意图、冲突三态分开，草稿与操作标识都在状态里；抉择是纯函数，界面只负责呈现，提交意图由返回类型显式给出）：

```ts
// draft 是输入框里用户当前敲的内容，与 mine（已提交的乐观值）分开持有：
// 输入框受控于 draft，等待期间的新输入写 draft 不写 mine，回滚 mine 时草稿还在。
// op 是操作标识（与 FE-CMP-006 同口径）：迟到回执/冲突先核对 op，不套到当前操作上
type FieldState =
  | { kind: 'confirmed'; value: string; version: number; draft: string }
  | { kind: 'pending'; op: string; confirmed: string; version: number; mine: string; draft: string }
  | {
      kind: 'conflict';
      op: string;
      base: string; // 我动手之前的值
      mine: string; // 我想改成的值，抉择前一直保留
      theirs: string; // 服务端当前值
      serverVersion: number;
      draft: string;
    };

export const inputValue = (state: FieldState): string => state.draft;
export const editDraft = (state: FieldState, draft: string): FieldState => ({ ...state, draft });

// 状态迁移返回可判别结果：不匹配信号显式标 ignored 供诊断，不静默吞掉
export type Transition =
  | { readonly kind: 'applied'; readonly state: FieldState }
  | {
      readonly kind: 'ignored';
      readonly state: FieldState;
      readonly reason: 'op-mismatch' | 'stale-version';
    };

// 收到 409/412：先核对 op 与版本单调性，再转成冲突态等用户抉择
export function onConflict(
  state: Extract<FieldState, { kind: 'pending' }>,
  op: string,
  server: { value: string; version: number }
): Transition {
  if (op !== state.op) return { kind: 'ignored', state, reason: 'op-mismatch' };
  // 乱序到达的旧冲突（版本未推进）不能生成更低版本的 conflict，否则选 take-theirs 会倒退版本
  if (server.version <= state.version) return { kind: 'ignored', state, reason: 'stale-version' };
  // 对方改成了与我相同的值：本无冲突，直接确认，草稿保留
  if (server.value === state.mine) {
    return {
      kind: 'applied',
      state: { kind: 'confirmed', value: state.mine, version: server.version, draft: state.draft }
    };
  }
  return {
    kind: 'applied',
    state: {
      kind: 'conflict',
      op: state.op,
      base: state.confirmed,
      mine: state.mine,
      theirs: server.value,
      serverVersion: server.version,
      draft: state.draft
    }
  };
}

// keep-mine 返回带提交意图的结果：调用方必须以 serverVersion 为基线、用新 op 真正发请求；
// 提交再被拒走 onRejected(newOp)，再次冲突走 onConflict(newOp)，不会永久停在「同步中」
export type ResolveOutcome =
  | { readonly kind: 'applied'; readonly state: FieldState }
  | {
      readonly kind: 'submit';
      readonly state: FieldState;
      readonly request: {
        readonly op: string;
        readonly value: string;
        readonly baseVersion: number;
      };
    };

export function resolveConflict(
  state: Extract<FieldState, { kind: 'conflict' }>,
  choice: 'keep-mine' | 'take-theirs',
  nextOp: string
): ResolveOutcome {
  if (choice === 'take-theirs') {
    // 选对方的：草稿还停在我提交的值上就跟着重置为对方的值；
    // 已经又敲了新内容（偏离 mine）的草稿保留，别把新输入一起抹掉
    return {
      kind: 'applied',
      state: {
        kind: 'confirmed',
        value: state.theirs,
        version: state.serverVersion,
        draft: state.draft === state.mine ? state.theirs : state.draft
      }
    };
  }
  const pending: FieldState = {
    kind: 'pending',
    op: nextOp,
    confirmed: state.theirs,
    version: state.serverVersion,
    mine: state.mine,
    draft: state.draft
  };
  return {
    kind: 'submit',
    state: pending,
    request: { op: nextOp, value: state.mine, baseVersion: state.serverVersion }
  };
}

// 明确拒绝时的回滚：只退回确认值，draft 原样保留，用户新输入不跟着消失
export function onRejected(
  state: Extract<FieldState, { kind: 'pending' }>,
  op: string
): Transition {
  if (op !== state.op) return { kind: 'ignored', state, reason: 'op-mismatch' };
  return {
    kind: 'applied',
    state: { kind: 'confirmed', value: state.confirmed, version: state.version, draft: state.draft }
  };
}
```

界面侧：输入框受控于状态里的 `draft`（`inputValue`），行内乐观展示读 `mine`，两者分开，回滚才不会吞掉等待期间新敲的内容；`pending` 时行尾显示「同步中」并进入控件的可访问描述；`conflict` 时弹出抉择，文案如「标题已被同事改成『新版方案』，你改的是『最终版方案』，保留哪一个？」，关掉后行尾留「待处理冲突」入口可重开；回滚时用预先存在的 `aria-live="polite"` 区域播报「标题未保存成功，已恢复为原值，你输入的内容还在」，不抢焦点。

## 反例

```ts
// 冲突自动重试覆盖：对方的修改被无声抹掉。首次提交带基线 ETag，收到 409 后
// 重新拉取最新 ETag 原样再发，等于宣布「我赢」
async function saveWithForce(id: string, title: string, baseEtag: string) {
  const put = (etag: string) =>
    fetch(`/api/docs/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'If-Match': etag },
      body: JSON.stringify({ title })
    });
  const res = await put(baseEtag);
  if (res.status === 409) {
    const latest = await fetch(`/api/docs/${id}`);
    const latestEtag = latest.headers.get('ETag'); // ETag 在响应头，不在 JSON 里
    if (latestEtag) await put(latestEtag);
  }
}
```

```ts
// 整表快照回滚：连带撤销别人已确认的修改，还顺手清掉用户草稿
function onSaveError(
  state: { rows: unknown[]; snapshotBeforeEdit: unknown[]; draftInput: { value: string } },
  showToast: (message: string) => void
) {
  state.rows = state.snapshotBeforeEdit;
  state.draftInput.value = '';
  showToast('保存失败');
}
```

## 例外与不适用条件

点赞、收藏、已读标记这类低后果、可逆、单字段开关，自动退回加一句提示就够了，不必弹抉择。字段本身可安全自动合并的（如标签集合的增删、互不重叠的字段各改各的），可按契约自动合并，但合并结果要让用户看得见、查得到。已经用 CRDT 等机制做实时协同收敛的编辑器，不再叠加本条的抉择界面。支付、发布等高后果操作本来就不该乐观上屏，见 FE-CMP-006。

## 检查方式与覆盖边界

开两个账号改同一条记录：乙先保存，甲再保存应看到冲突抉择，分别选「保留我的」与「用对方的」，最终值与版本号都对得上；「保留我的」须真的发出带新基线版本的提交，再次冲突时回到抉择而不是停在「同步中」。乐观保存被拒时，等待期间新输入的内容和焦点都还在。只用键盘和读屏走一遍回滚与冲突提示：弹窗焦点移入与还焦、关掉后从常驻入口重开、live region 播报都成立，确认不看颜色也能明白发生了什么、该选什么。

本仓未自动验证冲突呈现与回滚保留输入，双账号并发与读屏体验须在目标应用实测；冲突响应是否携带当前值与版本号取决于项目契约。
