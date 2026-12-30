---
id: FE-API-002
titleZh: 非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试
titleEn: Guard non-idempotent write operations against duplicate submission, enforce explicit timeouts, and forbid blind retries
summaryEn: Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry.
level: 强制
chapter: '12'
domain: API
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - ssr
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 创建订单、扣款支付、提交审批、发券等非幂等写接口
    - 慢网响应头/响应体超时中断、调用方主动取消与可重试读请求/真幂等写请求分级策略
sources:
  - key: whatwg-fetch-standard
    basis: 'WHATWG Fetch Standard（5.6 Fetch methods）未为 fetch() 规定默认的应用层超时时间，且同一 AbortSignal 贯穿请求发送与响应体读取阶段；若在 fetch() 返回响应头后立即清除超时定时器，响应体流挂起时将失去超时保护。'
    boundary: 'Fetch 标准仅提供基于 AbortSignal 的中止通道，不定义业务层防重复提交锁、接口成功状态码契约或后端幂等保障语义。'
  - key: whatwg-dom-abortsignal
    basis: 'WHATWG DOM Living Standard（AbortSignal）定义了 signal.aborted、signal.reason 与 AbortController.abort(reason)，支持在组合外部取消信号与内部超时信号时原样保留调用方取消原因，与超时中止及传输中断明确分离。'
    boundary: '组合外部 signal 与内部超时定时器时须在响应体读取完成后于 finally 释放定时器与事件监听器，避免监听器泄漏。'
  - key: ecma-262-standard
    basis: 'ECMA-262 §25.5.4.2 规定 JSON 序列化会调用对象可调用的 toJSON 方法；该同步方法可以触发外部 AbortSignal 中止。'
    boundary: '该标准定义序列化行为，不规定业务提交结果分类；序列化后、调用传输层前再次检查 signal 属于凌霄版安全约束。'
  - key: rfc-9110-http-semantics
    basis: 'RFC 9110 §9.2.2 限制非幂等请求的自动重试，§15.3.2 的 201 表示已创建资源，§15.5.21 的 422 表示无法处理内容中的指令。'
    boundary: '状态码本身不能证明订单库是否写入。以下库存拒绝回执及无副作用保证是示例接口约定，冲突或无法确认时先核实是凌霄版要求。'
  - key: lx-engineering-policy
    basis: '凌霄版按线上资损与重复下单事故的教训，定下四项强制工程要求：（1）写操作提交须在首个 await 前设置同步逻辑层在途锁及界面忙碌反馈；（2）常规请求须设置覆盖响应头与响应体读取的显式超时边界；（3）严格区分“确定业务拒绝”与“结果未确认（5xx/断连/超时/非契约空响应）”；（4）严禁仅因前端携带了幂等键请求头就假定服务端已实现真幂等，无服务端幂等契约保证时严禁盲重试。'
    boundary: '前端防重入锁与幂等键传参是前端侧必要防线，不能替代后端服务端真正的幂等存储校验、数据库唯一约束或分布式锁。'
verification:
  methods:
    - static
    - unit
    - browser
    - manual
  coverage: partial
  coverageSummary: '选择器拦截字面量写请求（POST/PUT/PATCH/DELETE）选项缺 signal（spread 选项放行、GET 不查），覆盖 JS/TS/TSX/Vue script 与夹具；单测提取正例覆盖 201/204/422/503/超时/取消/防重入等契约，服务端真实幂等实现与生产接口语义仍须跨端契约评审兜底。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（fetch 写请求缺 signal；诊断消息带规则 ID，spread 放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - unit-test-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-api-002-fetch-signal.ts
    - fixtures/lint/violations/fe-api-002-fetch-signal.ts
  tests:
    - tests/unit/doc-examples.test.ts
    - tests/unit/contracts.test.ts
    - scripts/verify-examples.mjs
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 核查所有非幂等写操作是否在首个 await 之前设置同步逻辑层在途锁（inFlight），且在 finally 中可靠释放，不只依赖延迟生效的按钮 disabled 样式
    - 核查网络请求封装是否明确界定了响应头超时与整次请求/响应体读取超时范围，并在响应体读取结束的 finally 中释放定时器与外部 AbortSignal 监听器
    - 核查无服务端幂等契约保障的 POST 遇到 503、其他 5xx、连接断开、超时或不符合接口契约的 204/畸形 2xx 时，是否归类为“结果未确认”并引导先核查状态，绝不误报为“确定已拒绝”或诱导盲重试
    - 核查使用 Idempotency-Key 时是否以明确服务端幂等契约（而非仅凭存在请求头）作为重试前提，且同一意图复用同键、修改内容/新意图更换新键，重试不顺延首次登记的过期时间、过期后同键不得再发
exceptions:
  allowed: true
  summary: '与后端契约化实现真幂等键校验的写接口允许在受控策略下复用同键重试；流式下载、SSE 与大文件分片上传改用分片/首字节/空闲超时替代固定短总超时。'
  conditions:
    - '服务端明确契约化实现并校验 Idempotency-Key（同键同载荷复用结果、同键异载荷拒绝冲突）时，允许在用户确认或受控退避下携带同一幂等键重试，但仍须保留防重入锁与超时边界'
    - 'Server-Sent Events（SSE）、WebSocket 长连接、大文件流式下载或分片上传不适用短请求总超时，应按协议拆分为连接/响应头超时（TTFB）、单分片超时或心跳空闲超时，并保留用户可触发的 AbortController 取消入口'
    - '对于框架内置请求层（如 Nuxt $fetch timeout 选项）已提供明确超时控制的场景，应核实该框架版本下 timeout 是仅限响应头还是覆盖整次读取，并在契约说明中写清边界'
  approvalAndVerification: '涉及写操作重试或幂等键机制的模块须在接口契约文档写明服务端防重语义，并通过单元测试验证并发双击仅发出 1 次请求、响应头与响应体超时均能精确中止、调用方取消保留原因且非幂等写不确定结果绝不盲重试。'
relatedRules:
  - FE-API-001
  - FE-ASYNC-001
  - FE-UX-002
keywords:
  zh:
    - 防重复提交
    - 非幂等写操作
    - 请求超时
    - 响应体超时
    - 禁止盲重试
    - 幂等键
    - 结果未确认
    - AbortSignal
    - 双击重复提交
    - 连点两下
    - 重复下单
    - 提交没反应
    - 下了两单
    - 提交两次
    - 重复扣款
    - 重复支付
  en:
    - duplicate submission guard
    - non-idempotent mutation
    - request timeout
    - body read timeout
    - no blind retry
    - idempotency key
    - outcome uncertain
    - abortsignal
---

## 正文规定

1. **非幂等写操作必须具备同步防重入保护**：
   - 对于创建订单、扣款支付、审批提交、发券、发表评论等非幂等写操作，必须在异步提交处理器**首个 `await` 之前**同步检查并置位逻辑层在途锁（如 `inFlight`），确保快速双击、连按 `Enter`/`Space` 或程序化重入不会在视图尚未重绘前发出多次并发请求；
   - 界面层同步反馈提交中忙碌态（禁用触发按钮或设置 `aria-busy="true"`），并在 `try ... finally` 中确保成功、拒绝、不确定结果、超时或取消后可靠解锁；
   - **严禁仅因前端传了 `Idempotency-Key` 请求头就推断服务端已具备幂等能力**：只有当接口契约明确声明服务端已实现幂等存储校验（同键同载荷复用、同键异载荷拒绝）时，才允许对同一提交意图复用该键执行受控重试；修改业务载荷或开启新提交意图必须生成新键。
2. **明确区分响应头超时、响应体读取超时与整次请求截止时间**：
   - 由于 WHATWG Fetch 标准不提供默认应用层超时，常规 JSON 读/写接口必须通过 `AbortController` + 定时器（或兼容基线内的 `AbortSignal.timeout` 组合）设置显式超时上限；
   - **禁止在 `fetch()` 返回响应头后立即提前解除超时定时器而放任 `response.text()` / `response.json()` 无限期挂起**：对常规短 JSON 接口应使用**覆盖整次请求与响应体读取**的总截止时间（或分别设置响应头超时与响应体读取超时），并在响应体读取完成后于 `finally` 统一清理定时器与外部 `AbortSignal` 监听；
   - **保留调用方 `AbortSignal` 语义**：当外部 `signal` 中止时，必须原样保留 `signal.reason` 并明确归类为调用方取消，不得与超时、传输中断或业务拒绝混淆。
3. **严格区分“契约确认成功”“确定性业务拒绝”与“提交结果未确认”**：
   - **成功判定必须绑定具体接口契约**：不得机械把所有 `2xx`（例如契约要求 `201 Created` + 订单回执却返回 `204 No Content` 或畸形 JSON）直接当作业务已确认成功；
   - **确定性拒绝**必须有契约保证未产生副作用，且状态码与回执一致。不能仅凭一组 `4xx` 推断未执行。示例仅接受 `422` 和完整库存不足回执作为明确拒绝。
   - **结果未确认**包括矛盾回执（如 `201` 配 `accepted: false`）、未约定状态或结构、`5xx`、断连及超时。必须引导用户先核实订单记录，严禁盲重试。
   - **取消等待不撤销业务写入**。调用前信号已中止则不发请求。`JSON.stringify` 可能调用载荷的 `toJSON()`，序列化期间也可能同步触发取消，因此必须在序列化后、调用传输层前再次检查 `signal.aborted`。调用传输层后停止等待，服务端可能已写入，必须保留原始 `reason` 并提示结果未确认。若序列化结果为 `undefined`，按请求构造失败处理，释放提交锁且不发送请求。

**区分按钮解锁和业务可重发。** 订单超时后允许回到可操作界面，但结果不明时先提供按业务流水查询的入口。若查询仍在处理，保留原意图与核对入口。只有服务端明确支持同一意图幂等重放时才按契约复用原键和原载荷。用户改了商品或数量后要重新确认。

## 原因与典型错误后果

- **把 `503` 或断连误报为“确定未提交”导致双重下单**：反代或网关在应用节点落库扣款后发生上游断开，浏览器收到 `503` 或网络错误；若前端将其归类为 `rejected` 并提示“提交失败，请重试”，用户再次点击将直接产生两笔订单或双重扣款；
- **仅在 `fetch()` 阶段计时导致响应体慢读永久卡死**：服务端快速吐出 HTTP 200 响应头后响应体流卡住，若 `clearTimeout` 在 `await fetch()` 结束时就执行，应用将永远卡在 `await response.text()` 与忙碌态，迫使用户刷新重提；
- **仅凭携带幂等键请求头就放行重试**：若后端接口并未真正持久化并比对 `Idempotency-Key`，前端盲目把“带了头”当作“已幂等”，重发请求同样会造成重复写入。

## 正例

`safeToRetryWithSameKey` 只表示返回结果时仍满足同键重试条件。等待回执时有效期可能已经结束，用户实际重发前还要再次核对。

本示例约定 `201` 配 `{ accepted: true, orderId }` 确认创建，`orderId` 为非空白字符串。服务端保证库存不足时在写入前返回 `422` 配 `{ accepted: false, code: "OUT_OF_STOCK", message }`，`message` 为非空白字符串。两种回执均为封闭结构。示例约定幂等键去除首尾空白后至少 8 个字符才可用于受控重试，这个长度是示例约束。其他组合先核实。示例提交器按表单生命周期创建，只保存已用键对应的载荷摘要与首次登记时间并设保留期（默认 10 分钟，须不超过服务端幂等承诺有效期），过期时间以首次登记为准、重试不顺延，过期后同键再提交会被阻断并要求先对账再换新键——服务端承诺过期后同键重发可能被当新意图重复落库，本地记录不能靠重试续命。`timeoutMs`/`intentTtlMs` 传 `NaN`、`Infinity` 或非正数时构造即抛 `RangeError`，不让非法数值把过期判断和超时一起废掉。序列化/请求头构造失败属请求未发出的 `request-error`，与网络未确认分开。新意图须换键，即便正文相同。仅在服务端幂等承诺有效期内、原意图和正文均不变时，调用方才可按策略受控重试。

```ts
export type TimeoutStage = 'headers' | 'body';

export class TimeoutError extends Error {
  public readonly timeoutMs: number;
  public readonly stage: TimeoutStage;

  public constructor(timeoutMs: number, stage: TimeoutStage) {
    super(
      stage === 'headers'
        ? `请求等待响应头超过 ${timeoutMs}ms 未返回`
        : `读取响应体超过 ${timeoutMs}ms 未完成`
    );
    this.name = 'TimeoutError';
    this.timeoutMs = timeoutMs;
    this.stage = stage;
  }
}

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 覆盖“等待响应头 + 读取完整响应体”的总超时封装：
 * - 完整保留外部 AbortSignal 的 aborted/reason 语义；
 * - 仅在响应体读取结束后于 finally 释放定时器与事件监听，防止响应体慢读逃逸超时保护。
 */
export async function fetchAndReadTextWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: FetchLike = (...args) => globalThis.fetch(...args),
  acceptHeaders?: (response: Response) => boolean
): Promise<{
  readonly response: Response;
  readonly rawText: string;
  readonly headersRejected: boolean;
}> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError('timeoutMs 须为正的有限毫秒数');
  }
  const controller = new AbortController();
  const externalSignal = init.signal;
  let stage: TimeoutStage = 'headers';

  if (externalSignal?.aborted) throw externalSignal.reason;
  let stop!: (reason: unknown) => void;
  const stopped = new Promise<never>((_resolve, reject) => {
    stop = (reason) => {
      reject(reason);
      controller.abort(reason);
    };
  });
  const onExternalAbort = (): void => stop(externalSignal?.reason);
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timerId = setTimeout(() => stop(new TimeoutError(timeoutMs, stage)), timeoutMs);

  try {
    const response = await Promise.race([
      fetchImpl(url, { ...init, signal: controller.signal }),
      stopped
    ]);
    // 媒体类型等响应头契约在读体前核对（协同 FE-API-001），不合约定不读体
    if (acceptHeaders && !acceptHeaders(response)) {
      response.body?.cancel().catch(() => undefined);
      return { response, rawText: '', headersRejected: true };
    }
    stage = 'body';
    const rawText = await Promise.race([response.text(), stopped]);
    return { response, rawText, headersRejected: false };
  } finally {
    clearTimeout(timerId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export type OrderSubmissionResult =
  | { readonly status: 'submitted'; readonly orderId: string; readonly message: string }
  | { readonly status: 'intent-conflict'; readonly message: string }
  | { readonly status: 'duplicate-blocked'; readonly message: string }
  | {
      readonly status: 'rejected';
      readonly kind: 'business-rejected';
      readonly httpStatus: number;
      readonly code?: string;
      readonly message: string;
    }
  | {
      readonly status: 'outcome-uncertain';
      readonly reason: 'timeout' | 'network' | 'server-http' | 'unexpected-response';
      readonly stage?: TimeoutStage;
      readonly httpStatus?: number;
      readonly safeToRetryWithSameKey: boolean;
      readonly message: string;
    }
  | {
      readonly status: 'outcome-uncertain';
      readonly cause: 'caller-abort';
      readonly reason: unknown;
      // 与其他未确认分支同一口径：仅服务端真幂等且同键同载荷时才为 true，不因取消而硬编码 false
      readonly safeToRetryWithSameKey: boolean;
      readonly message: string;
    }
  | { readonly status: 'request-error'; readonly message: string }
  | { readonly status: 'aborted'; readonly reason: unknown; readonly message: string };

export interface OrderSubmitOptions {
  readonly timeoutMs?: number;
  readonly fetchImpl?: FetchLike;
  /** 仅当服务端明确契约化实现了真幂等存储校验时才可设为 true，绝不能仅凭请求头存在推断 */
  readonly serverIdempotencyGuaranteed?: boolean;
  /** 意图重试有效期从首次登记起算，须不超过服务端幂等承诺有效期；过期记录在提交器（表单）生命周期内作为墓碑保留并阻断同键复用，须先核实后使用新键；只存载荷摘要不存正文 */
  readonly intentTtlMs?: number;
}

export interface OrderSubmitCallOptions {
  readonly idempotencyKey?: string;
  readonly signal?: AbortSignal;
}

export function createOrderSubmitter(
  submitUrl: string,
  options: OrderSubmitOptions = {}
): {
  readonly isInFlight: () => boolean;
  readonly submit: (
    payload: Record<string, unknown>,
    callOptions?: OrderSubmitCallOptions
  ) => Promise<OrderSubmissionResult>;
} {
  const timeoutMs = options.timeoutMs ?? 10_000;
  // NaN/Infinity/非正数必须当场报错：NaN 的 TTL 会让 expiresAt 变成 NaN，
  // 过期判断永远为假，墓碑既不过期也不阻断；NaN 超时会被 setTimeout 当 0 立即触发
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError('timeoutMs 须为正的有限毫秒数');
  }
  const fetchImpl = options.fetchImpl ?? ((...args) => globalThis.fetch(...args));
  const serverIdempotencyGuaranteed = options.serverIdempotencyGuaranteed === true;
  const intentTtlMs = options.intentTtlMs ?? 10 * 60_000;
  if (!Number.isFinite(intentTtlMs) || intentTtlMs <= 0) {
    throw new RangeError('intentTtlMs 须为正的有限毫秒数');
  }
  const intents = new Map<
    string,
    { readonly digest: string; readonly firstSeenAt: number; readonly expiresAt: number }
  >();
  const digestOf = (body: string): string => {
    // 示例用长度+FNV 摘要避免长期保留请求正文；生产环境应换为抗碰撞摘要（如 SHA-256）
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i += 1) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return `${body.length}:${(hash >>> 0).toString(16)}`;
  };
  // 意图记录随提交器（表单）生命周期保留：过期不删除，留作墓碑阻断同键复用
  let inFlight = false;

  return {
    isInFlight: () => inFlight,

    async submit(payload, callOptions = {}): Promise<OrderSubmissionResult> {
      // 合规一：首个 await 之前同步加锁，拦截快速双击、连按 Enter 与程序化重入
      if (inFlight) {
        return { status: 'duplicate-blocked', message: '订单正在提交中，请勿重复点击' };
      }

      inFlight = true; // 序列化之前就置位，payload 的 toJSON 重入也绕不过防重
      const externalSignal = callOptions.signal;
      if (externalSignal?.aborted) {
        inFlight = false;
        return {
          status: 'aborted',
          reason: externalSignal.reason,
          message: '提交已在发起前取消'
        };
      }

      const trimmedKey = callOptions.idempotencyKey?.trim() ?? '';

      // 分阶段（协同 FE-API-001）：序列化与请求头构造在发出请求之前完成，
      // 其抛错（循环引用、BigInt、非法头值）是 request-error，请求未发出，绝不能判为 network 未确认
      let body: string;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        body = JSON.stringify(payload);
        // JSON.stringify 可能运行 payload.toJSON；序列化后再检查，确保同步取消时请求尚未发出
        if (externalSignal?.aborted) {
          inFlight = false;
          return {
            status: 'aborted',
            reason: externalSignal.reason,
            message: '提交已在发起前取消'
          };
        }
        if (body === undefined) throw new TypeError('Payload has no JSON representation');
        if (trimmedKey.length > 0) headers['Idempotency-Key'] = trimmedKey;
        new Request(submitUrl, { method: 'POST', headers, body }); // URL 与头一并预检：非法 URL 在此抛错归 request-error，不进网络 catch（Node 须传绝对 URL）
      } catch {
        inFlight = false;
        return { status: 'request-error', message: '请求构造失败，未发出请求，请修正提交内容' };
      }

      const now = Date.now();
      let intentExpiresAt = 0;
      if (trimmedKey.length > 0) {
        const existing = intents.get(trimmedKey);
        if (existing && existing.digest !== digestOf(body)) {
          inFlight = false;
          return { status: 'intent-conflict', message: '提交内容已变更，新意图请使用新键' };
        }
        if (existing && existing.expiresAt <= now) {
          // 服务端幂等承诺可能已过期：同键再发会被当新意图重复落库，必须先对账再换新键
          inFlight = false;
          return {
            status: 'intent-conflict',
            message: '幂等意图已过期，请先核实订单记录，确认后使用新键重新提交'
          };
        }
        if (existing) {
          intentExpiresAt = existing.expiresAt;
        } else {
          // 过期时间以首次登记为准，重试不顺延——本地保留期不能靠重试无限续命
          intentExpiresAt = now + intentTtlMs;
          intents.set(trimmedKey, {
            digest: digestOf(body),
            firstSeenAt: now,
            expiresAt: intentExpiresAt
          });
        }
      }
      // 等待回执期间也可能过期。返回结果时检查，真正重发前仍须重新核对。
      const canRetryNow = () =>
        serverIdempotencyGuaranteed && trimmedKey.length >= 8 && intentExpiresAt > Date.now();
      try {
        const { response, rawText, headersRejected } = await fetchAndReadTextWithTimeout(
          submitUrl,
          {
            method: 'POST',
            headers,
            body,
            redirect: 'error', // 示例契约：写接口不跟随重定向；通用项目按接口契约决定，勿照抄为通则
            signal: externalSignal
          },
          timeoutMs,
          fetchImpl,
          (res) => {
            // 非约定回执状态（5xx、其他 4xx/2xx）不读响应体：先读体再分类会让
            // 500 的慢读/挂起响应体把结果误报成超时或断连。约定状态在读体前核媒体类型（协同 FE-API-001）
            if (res.status !== 201 && res.status !== 422) return false;
            const mediaType = (res.headers.get('content-type') ?? '')
              .split(';', 1)[0]
              ?.trim()
              .toLowerCase();
            return mediaType === 'application/json' || mediaType?.endsWith('+json') === true;
          }
        );
        const safeToRetryWithSameKey = canRetryNow();

        // 合规二：5xx（含 503）及未约定非成功状态绝不归类为“确定未执行”
        if (response.status >= 500) {
          return {
            status: 'outcome-uncertain',
            reason: 'server-http',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? `服务端暂不可用（HTTP ${response.status}），结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试`
              : `服务端返回 HTTP ${response.status}，提交结果暂未确认，请先刷新订单列表核实，切勿盲目重复提交`
          };
        }

        // 合规三：状态码和回执必须成对核验；204 或其他非预期状态不能盲目视作确认创建
        if (response.status !== 201 && response.status !== 422) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: `服务端返回非预期响应（HTTP ${response.status}），无法确认订单创建回执，请先刷新订单列表核实`
          };
        }

        if (headersRejected) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: '服务端回执媒体类型不是 JSON，无法确认订单创建结果，请先刷新核实'
          };
        }

        if (rawText.trim().length === 0) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: `服务端返回非预期响应（HTTP ${response.status}），无法确认订单创建回执，请先刷新订单列表核实`
          };
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(rawText) as unknown;
        } catch {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: '服务端响应体不是合法 JSON，无法确认订单创建结果，请先刷新核实'
          };
        }

        if (
          response.status === 422 &&
          isRecord(parsed) &&
          Object.keys(parsed).length === 3 &&
          parsed.accepted === false &&
          parsed.code === 'OUT_OF_STOCK' &&
          typeof parsed.message === 'string' &&
          parsed.message.trim().length > 0
        ) {
          return {
            status: 'rejected',
            kind: 'business-rejected',
            httpStatus: response.status,
            code: parsed.code,
            message: parsed.message
          };
        }

        if (
          response.status === 201 &&
          isRecord(parsed) &&
          Object.keys(parsed).length === 2 &&
          parsed.accepted === true &&
          typeof parsed.orderId === 'string' &&
          parsed.orderId.trim().length > 0
        ) {
          return {
            status: 'submitted',
            orderId: parsed.orderId,
            message: `订单 ${parsed.orderId} 提交成功`
          };
        }

        return {
          status: 'outcome-uncertain',
          reason: 'unexpected-response',
          httpStatus: response.status,
          safeToRetryWithSameKey,
          message: '订单回执缺少有效确认字段，请先刷新列表核实后再操作'
        };
      } catch (error: unknown) {
        const safeToRetryWithSameKey = canRetryNow();
        // 合规四：优先区分调用方主动取消并原样保留 reason
        if (externalSignal?.aborted) {
          return {
            status: 'outcome-uncertain',
            cause: 'caller-abort',
            reason: externalSignal.reason,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? '已停止等待，订单提交结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试'
              : '已停止等待，订单提交结果未确认，请先核实订单记录，切勿重复提交'
          };
        }
        if (error instanceof TimeoutError) {
          return {
            status: 'outcome-uncertain',
            reason: 'timeout',
            stage: error.stage,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? `${error.message}，结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试`
              : `${error.message}，提交结果暂未确认，请刷新订单列表核实后再决定是否重新下单`
          };
        }
        // 连接断开/传输故障同样属于结果未确认，严禁归类为确定已拒绝
        return {
          status: 'outcome-uncertain',
          reason: 'network',
          safeToRetryWithSameKey,
          message: safeToRetryWithSameKey
            ? '网络连接中断，结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试'
            : '网络连接中断，服务端处理结果暂未确认，请先刷新订单列表核实，切勿盲目重复提交'
        };
      } finally {
        // 合规五：任何路径结束均可靠解锁，确保后续合法新意图可继续提交
        inFlight = false;
      }
    }
  };
}
```

## 反例

```ts
// 违规一：无同步防重入锁，快速双击或连按 Enter 会发出多次并发 POST
// 违规二：未设置响应头/响应体超时边界，慢网可能永久悬停
// 违规三：将 503 与连接断开直接当作安全可重试失败并循环盲重试 3 次，极易造成重复扣款
export async function submitPaymentUnsafe(orderId: string, amount: number): Promise<Response> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch('/api/payments/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, amount })
      });
      if (response.ok) {
        return response;
      }
    } catch {
      // 静默盲重试非幂等写请求，存在严重重复扣款风险
    }
  }
  throw new Error('支付失败');
}
```

## 例外与不适用条件

- 服务端已明确契约化实现并校验 `Idempotency-Key`（同键同载荷复用结果、同键异载荷拒绝冲突）的写接口，在保证同一提交意图复用同一幂等键的前提下，允许按退避策略执行受控重试，但仍必须保留同步防重入保护与单次超时上限。
- 长连接与大体积传输（SSE、WebSocket、文件分片上传、大文件流式下载）不应使用短固定总请求超时，而应拆分为首字节/响应头超时、单分片超时或心跳空闲超时，并向用户提供主动取消通道。
- 纯只读幂等查询（如 `Rule Explorer` 与 Angular 样板的 `GET index.json`）不涉及非幂等重复写入资损风险，但常规读接口仍须设置显式超时边界与过期结果防护（参见 `FE-ASYNC-001`）。

## 检查方式与覆盖边界

让服务端完成写入后中断回执。检查页面没有宣布失败并诱导再买一次，恢复后查到原订单且权威记录只有一笔。仅统计点击次数无法证明服务端去重。

- **自动化正例实测与样板校验（`partial`）**：
  - `tests/unit/doc-examples.test.ts` 直接提取并执行本条正例，逐项验证 `201` 确认成功、`204` 非预期空响应、`422` 配合约定的库存拒绝回执、冲突回执与未约定 `4xx`、`503` 及不确定 `5xx`、连接断开、响应头超时、响应体慢读超时、本地 HTTP 服务先记录写入再于等头和读体阶段取消、发起前取消零请求、原始原因和监听清理、并发重复提交拦截、失败后解锁、具备/不具备服务端幂等契约时的 `safeToRetryWithSameKey` 区分以及后续新意图恢复；
  - 本仓 `Rule Explorer`（`examples/rule-explorer/src/loader.ts`）与四大框架样板分别针对只读拉取超时、提交防重入锁定及表单/API 契约进行了对齐实现与真实 Chromium 验证。
- **人工评审边界**：静态代码分析无法自动证实远端服务端接口是否真正实现了幂等存储与并发唯一约束，必须在跨端接口契约评审与联调测试中核实。
