---
id: FE-API-009
titleZh: 离线写操作先入持久队列，重连后逐项对账再清队
titleEn: Queue offline writes durably and reconcile each one after reconnecting
summaryEn: Persist queueable writes in an outbox with idempotency keys, flush on multiple triggers, and reconcile unknown outcomes instead of blindly resending.
level: 推荐
chapter: '12'
domain: API
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - worker
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 巡检、仓储、表单类应用在弱网或无网时继续录入，恢复网络后统一同步
    - 移动端提交中途断网，用户以为已保存，实际上请求没到服务端
sources:
  - key: mdn-background-sync
    basis: Background Synchronization API 允许把同步工作交给 Service Worker 在网络恢复时处理，页面注册带 tag 的 sync 请求，Worker 在 sync 事件中执行发送；该 API 依赖 Service Worker、仅在安全上下文可用。
    boundary: 该 API 非 Baseline，核验时仅 Chromium 系浏览器实现，Firefox 与 Safari 不支持；它只提供「网络恢复了」的触发信号，不存储队列数据、不保证恰好发送一次，不能作为离线队列的唯一机制。
  - key: rfc-9110-http-semantics
    basis: RFC 9110 §9.2.2 限制非幂等请求的自动重试。§15.5.2 的 401 表示请求因缺少有效认证凭据而未执行。409 表示请求与目标资源当前状态冲突，412 表示请求头中的前置条件（如 If-Match）求值不成立。
    boundary: 队列顺序、登录暂停是否计入重试次数、退避节奏与对账接口由项目契约定义。
  - key: lx-engineering-policy
    basis: 入队前须有服务端幂等契约与按操作标识对账的查询入口；队列条目带操作标识、载荷、基线版本与状态，界面如实呈现待同步/冲突/失败，不得把入队说成已保存；身份变化时暂停队列，禁止跨身份重放。
    boundary: 支付等不可逆或强实时写操作不适合静默排队；队列中载荷的敏感度与保留期限服从业务与安全约束。
verification:
  methods:
    - unit
    - manual
  coverage: partial
  coverageSummary: 单测执行冲刷正例，检查重试上限、终态、登录恢复、对账顺序和账号过滤。持久化、退避调度与服务端幂等须在目标应用联调。
  checkers: []
  fixtures: []
  tests:
    - tests/unit/doc-examples.test.ts
  manualReviewPoints:
    - 断网录入后杀掉页面重开，队列条目仍在且状态为待同步，界面没有宣称已保存
    - 服务端已落库但回执丢失时重连，靠操作标识对账确认已生效，不产生第二条记录
    - 队列中途登录过期或切换账号，发送暂停且不以新身份重放旧条目
    - 制造版本冲突、连续暂时性失败与多标签页同时冲刷：冲突转冲突态不覆盖、重试有上限与退避、同一条目不被两个页面同时发出
exceptions:
  allowed: true
  summary: 支付、扣款、抢占类不可逆写操作不静默排队，离线时明确告知无法提交。
  conditions:
    - 服务端幂等契约与按操作标识对账查询缺一不可，缺任何一个的写接口不得入队自动重发，只能保留草稿等用户手动确认
    - 纯只读数据的离线缓存不适用本条，按缓存失效策略处理
  approvalAndVerification: 哪些写操作可入队须逐项评审并写进接口契约，评审结论与对账接口一并留存。
relatedRules:
  - FE-API-002
  - FE-API-005
  - FE-API-006
  - FE-CMP-006
  - FE-CMP-007
keywords:
  zh:
    - 离线队列
    - 断网重连
    - 重连对账
    - 待同步
    - outbox
    - 后台同步
  en:
    - offline queue
    - outbox
    - reconnect reconciliation
    - pending sync
    - background sync
---

## 正文规定

场景：巡检员在地下车库录了十条记录，信号时有时无。界面若每条都转圈报错，他会改用纸笔；若界面假装「已保存」而请求根本没发出去，数据丢了都不知道。离线队列要解决的是中间状态：先把写操作可靠地存下来，如实告诉用户还没同步，网络回来后逐项发、逐项核对。

1. **先落盘，再谈发送；入队不等于已保存。** 可入队的写操作先写进持久存储（浏览器里通常是 IndexedDB），条目至少带：客户端生成的操作标识（同时作幂等键，用 `crypto.randomUUID()` 这类强唯一方式生成）、入队时的登录主体标识、载荷、它所基于的服务端版本、创建时间、单调递增的入队序号与当前状态。`ownerId` 只用于客户端防止误发，不能充当授权依据；服务端必须依据当前认证主体独立校验身份与资源权限。序号不能省：持久存储按主键取回的顺序不等于入队顺序，没有序号就无从保证同对象按序发送。写进内存数组不算入队——页面一关就没了。界面状态要诚实：待同步、同步中、冲突、失败分别呈现，「已保存到本机、待同步」和「已提交」是两句话，不能混着说。
2. **入队资格先审，不是所有写都能排。** 前提是服务端有幂等契约（同键同载荷只生效一次，见 FE-API-002），并且能按操作标识查询这条到底生效没有，两个缺一不可：只有对账、没有幂等时，查到「未生效」与原请求迟到落库之间仍有竞态，重发照样可能重复。缺任何一个的接口，自动重发就是在赌会不会重复落库，只能保留草稿、等用户手动确认。支付、扣款这类不可逆操作不静默排队，离线时直接告诉用户现在提交不了。
3. **触发发送的时机要多路，`navigator.onLine` 只能当提示。** 应用启动、收到 `online` 事件、页面重新可见、用户手动点「立即同步」，都应尝试冲刷队列。`onLine` 为真只说明连上了某个网络，不代表你的服务端可达（连着没外网的路由器它也报在线），所以它只能用来决定「值得试一次」，发送成功与否以请求结果为准。Background Sync 可以作为增强：注册 sync 后，Chromium 系浏览器会在网络恢复时唤醒 Service Worker 发送，哪怕页面已关。但它目前只有 Chromium 系支持，Firefox 和 Safari 没有，队列机制不能只靠它；且它只给信号不存数据，队列本体仍在 IndexedDB 里。
4. **冲刷要防并发、防乱序、防无限重试。** 同一时刻只跑一个冲刷（多标签页时用 Web Locks 或等效互斥，避免两个页面同时发同一条）。同一业务对象上的操作按入队序号发，前一条未确认（失败、冲突、未决）时同对象的后一条不许越过它先发；不同对象之间可以并行，某个对象的暂时性失败只堵它自己这一组，不连带停住其他对象。失败分三类处置：网络错误或 5xx 这类暂时性失败，退避后重试，退避带上限和抖动，别在重连瞬间把积压全砸向服务端；明确的业务拒绝（如校验不通过）不要重试，把条目转成失败态让用户看见、能改、能删；409/412 这类冲突说明服务端版本已变，转冲突态按 FE-CMP-007 呈现，不自动覆盖。登录过期（401）时整队暂停，等重新登录；换了账号登录，旧账号的队列绝不能以新身份发出去（见 FE-API-005）。
5. **结果未确认时先对账，再决定重不重发。** 最危险的时刻是请求发出去了、回执没回来：服务端可能已经落库。此时条目状态是「未确认」；发送途中页面被杀或刷新、条目以「发送中」残留在存储里的，同样按未确认处理——它正是回执可能已丢失的那一条，绝不能当新条目直接重发。重连后先按操作标识查询服务端：已生效就清队并更新本地状态；查无此条且服务端幂等契约成立，才用同一操作标识重发；查不到也无法确认的，保留条目并提示用户，不要换个新标识当新操作再发一遍——那正是重复记录的来源。

## 原因与典型错误后果

只在内存里攒一个数组、监听 `online` 事件后逐个重发 POST，是最常见的离线队列雏形，也是事故最多的：关页面全丢、多标签页重复发、回执丢失后重发产生两条一模一样的巡检记录，事后还查不清哪条是真的。把 `onLine` 当「已联网」的证明，则会在连着无外网 Wi-Fi 时把队列发个精光、条条失败，又把失败误报成业务拒绝。界面把入队说成「保存成功」更糟：用户放心离开，数据其实还躺在手机里，甚至已被清缓存带走。

## 正例

`paused-auth` 表示整队暂停。仅当接口按 401 语义确认此次请求未执行，才退还本次尝试次数。调用方应暂停自动触发，等同一账号重新登录后再继续。无法确认是否执行时，保留 `unknown` 并先对账。

条目状态机与冲刷骨架（存储与发送由调用方注入，示例只裁决分类与顺序）：

```ts
type OutboxEntry = {
  opId: string; // 客户端生成（crypto.randomUUID() 级唯一），同时作幂等键，重发不换
  aggregateId: string;
  ownerId: string; // 入队时的登录主体，仅供客户端防误发；服务端必须按认证主体独立校验授权
  payload: unknown;
  baseVersion: number;
  createdAt: number;
  seq: number; // 单调递增入队序号；排序按 seq，不按 opId 主键序
  state: 'queued' | 'sending' | 'unknown' | 'conflict' | 'failed';
  attempts: number;
};

type SendResult =
  | { kind: 'confirmed' }
  | { kind: 'rejected'; message: string } // 明确业务拒绝，不重试
  | { kind: 'conflict' } // 409/412，转冲突呈现
  | { kind: 'auth-expired' } // 401 确认请求未执行，暂停至重新登录
  | { kind: 'transient' } // 网络错误/5xx，退避重试
  | { kind: 'unknown' }; // 回执丢失，先对账

// reconcile(opId) 按操作标识查服务端：'applied' 已生效、'absent' 确认未生效、
// 'undecided' 查不清。查不清时条目保持 unknown，绝不换新标识重发。
// loadQueued 返回全部未清队条目（含 failed/conflict），本函数按 seq 排序、
// 显式跳过终态；currentOwnerId 为当前登录主体，不符的条目一律不发。
// send 抛错按回执丢失（unknown）处理，reconcile 抛错按查不清处理；
// save/remove 抛错则向上抛——条目停在 sending，下次冲刷走对账恢复，不会盲发。
async function flushOutbox(deps: {
  loadQueued: () => Promise<OutboxEntry[]>;
  save: (entry: OutboxEntry) => Promise<void>;
  remove: (opId: string) => Promise<void>;
  send: (entry: OutboxEntry) => Promise<SendResult>;
  reconcile: (opId: string) => Promise<'applied' | 'absent' | 'undecided'>;
  currentOwnerId: string; // 客户端防误发检查；不能替代服务端认证与授权校验
  maxAttempts: number; // 契约定的尝试上限，运行时必须是至少为 1 的安全正整数
}): Promise<{
  status: 'drained' | 'partial' | 'paused-auth' | 'retry-later';
  remaining: number; // 本次冲刷后仍未清队的条目数，drained 时为 0
}> {
  if (!Number.isSafeInteger(deps.maxAttempts) || deps.maxAttempts < 1) {
    throw new RangeError('maxAttempts must be a positive safe integer');
  }
  const entries = [...(await deps.loadQueued())].sort((a, b) => a.seq - b.seq);
  const blocked = new Set<string>(); // 前一条未确认的聚合，后一条不许越过
  let remaining = 0;
  let retryLater = false;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry === undefined) {
      throw new Error(`loadQueued returned an invalid entry at index ${i}`);
    }
    if (blocked.has(entry.aggregateId)) {
      remaining += 1;
      continue;
    }
    if (entry.ownerId !== deps.currentOwnerId) {
      blocked.add(entry.aggregateId); // 旧账号条目绝不以新身份发出
      remaining += 1;
      continue;
    }
    if (entry.state === 'failed' || entry.state === 'conflict') {
      blocked.add(entry.aggregateId); // 终态等用户处置，不自动重发
      remaining += 1;
      continue;
    }
    if (entry.state === 'sending') {
      // 上次发送途中崩溃/刷新残留：请求可能已落库，先转 unknown 对账
      entry.state = 'unknown';
      await deps.save(entry);
    }
    if (entry.state === 'unknown') {
      let verdict: 'applied' | 'absent' | 'undecided';
      try {
        verdict = await deps.reconcile(entry.opId);
      } catch {
        verdict = 'undecided';
      }
      if (verdict === 'applied') {
        await deps.remove(entry.opId);
        continue;
      }
      if (verdict === 'undecided') {
        blocked.add(entry.aggregateId); // 留待下次对账，不盲发，后条也不越过
        remaining += 1;
        continue;
      }
      // 'absent' 且服务端幂等契约成立：落回 queued，用同一 opId 重发
      entry.state = 'queued';
    }
    if (entry.attempts >= deps.maxAttempts) {
      entry.state = 'failed'; // 尝试耗尽，转失败态让用户看见，不无限重试
      await deps.save(entry);
      blocked.add(entry.aggregateId);
      remaining += 1;
      continue;
    }
    entry.state = 'sending';
    entry.attempts += 1;
    await deps.save(entry);
    let result: SendResult;
    try {
      result = await deps.send(entry);
    } catch {
      result = { kind: 'unknown' }; // 发送抛错无法证明未落库，按未确认处理
    }
    switch (result.kind) {
      case 'confirmed':
        await deps.remove(entry.opId);
        break;
      case 'rejected':
        entry.state = 'failed';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
      case 'conflict':
        entry.state = 'conflict';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
      case 'auth-expired':
        entry.attempts -= 1; // 本次未执行，保留先前已消耗的次数
        entry.state = 'queued';
        await deps.save(entry);
        // 身份问题影响全队：本条及其后未处理的都不发，等重新登录
        return { status: 'paused-auth', remaining: remaining + (entries.length - i) };
      case 'transient':
        entry.state = entry.attempts >= deps.maxAttempts ? 'failed' : 'queued';
        await deps.save(entry);
        blocked.add(entry.aggregateId); // 只堵本聚合，其他对象继续
        remaining += 1;
        if (entry.state === 'queued') retryLater = true;
        break;
      case 'unknown':
        entry.state = 'unknown';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
    }
  }
  return {
    status: remaining === 0 ? 'drained' : retryLater ? 'retry-later' : 'partial',
    remaining
  };
}
```

调用方负责：入队时生成 opId、分配单调 seq、写入 ownerId 与 createdAt，先写 IndexedDB 再更新界面为待同步；`ownerId` 只作客户端防误发提示，服务端仍须依据认证主体独立校验授权；启动、`online`、页面可见、手动同步时调用冲刷且保证单飞（多标签页用 Web Locks 互斥）；拿到 `retry-later` 后按带上限和抖动的退避定时再触发，不要立即连环重试，`partial` 时把未清队条数如实呈现，不要宣称同步完成；支持 Background Sync 时额外注册 sync 作为页面关闭后的兜底触发。

## 反例

```js
const pending = []; // 只在内存里，关页面全丢
window.addEventListener('online', async () => {
  for (const item of pending.splice(0)) {
    // 无操作标识、无对账：回执丢失过的请求重发就是重复落库
    await fetch('/api/inspections', { method: 'POST', body: JSON.stringify(item) });
  }
  showToast('全部保存成功'); // 发没发成根本没核对
});
```

## 例外与不适用条件

支付、扣款、抢占库存这类不可逆或强实时写操作不静默排队，离线时明确告知无法提交并保留填写内容。服务端幂等契约与按操作标识对账查询缺任何一个的接口，不得入队自动重发。队列载荷含敏感信息时，保留期限、退出登录清理与存储保护按业务安全要求收紧，不能为了同步方便长期明文躺在本地。纯只读数据的离线缓存不适用本条。

## 检查方式与覆盖边界

`tests/unit/doc-examples.test.ts` 从正例提取 `flushOutbox`，用内存中的队列和模拟回执核对重试上限、终态、登录恢复、对账顺序和账号过滤。

断网录入几条后关掉页面重开：条目仍在、状态待同步、界面没宣称已保存。让服务端落库后故意断开回执，重连后应靠对账清队且服务端只有一条记录。队列发送中途让登录过期，整队暂停；换账号登录，旧条目不被发出。制造一条版本冲突，条目转冲突态而不是覆盖服务端新值。

本仓无离线队列实现与服务端幂等契约，持久化、退避与对账的实际行为须在目标应用联调验收；Background Sync 的支持面以核验日 MDN 记载为准，未实测 Firefox/Safari。
