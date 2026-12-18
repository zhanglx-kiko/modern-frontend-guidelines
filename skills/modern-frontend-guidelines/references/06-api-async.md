<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 12 网络请求、API 契约与异步竞态治理

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **3** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-API-001` | 【强制】 | 12 | 使用外部响应数据前验证 HTTP 结果及数据契约 | 类型检查 + 单元测试 + 浏览器测试 + 人工评审 |
| `FE-API-002` | 【强制】 | 12 | 非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试 | 单元测试 + 浏览器测试 + 人工评审 |
| `FE-ASYNC-001` | 【强制】 | 12 | 过期异步结果不得覆盖当前有效状态 | 单元测试 + 浏览器测试 + 人工评审 |

## 第 12 章 网络请求、API 契约、异常处理与前后端协同

### FE-API-001【强制】使用外部响应数据前验证 HTTP 结果及数据契约

- **English**: Validate HTTP outcomes and runtime data contracts before consuming external responses
- **Summary**: Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status contracts, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：ssr / client-runtime / test；语言：typescript / javascript（ES2022+ / TypeScript 6.0 (strict)）；场景：Fetch API 与外部 JSON 接口响应消费；同源静态索引与按需详情 JSON 读取
- **验证与门禁**：类型检查 + 单元测试 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TS-001`、`FE-ASYNC-001`、`FE-UX-001`

#### 正文规定

1. 使用 `fetch()` 消费外部数据时，**必须依据 WHATWG Fetch 与 DOM 规范中可可靠观察的执行阶段分层处理错误**，禁止依赖浏览器或 Node 英文错误消息正则作为平台契约（下列错误分类标识为凌霄版工程约定，非 WHATWG 强制枚举）：
   - **请求构造与参数错误（`request-error`）**：先校验业务参数（如规则编号格式），再显式执行 `new Request(url, init)`。在 Request 构造阶段抛出的异常（非法 URL 如 `http://[`、禁用或非法 HTTP 方法如 `TRACE`/`BAD METHOD`、`GET`/`HEAD` 携带 `body`、非法请求头等）统一归类为 `request-error`；
   - **主动取消（保留 `AbortSignal` 原始 `reason`）**：按 WHATWG Fetch `#dom-global-fetch` 步骤，在 `new Request(...)` 之后、发包之前及 `fetch()`/`response.text()` 异常分支检查 `signal.aborted`，原样上抛 `signal.reason`（支持 `AbortSignal.abort(new Error('...'))`、字符串等任意自定义 reason 以及默认 `AbortError`），**禁止将自定义 abort reason 误报为网络故障或请求构造错误**；
   - **请求发送与传输失败（`network`）**：`new Request(url, init)` 成功且未中止的前提下，`fetch(request)` 仍以非中止异常拒绝时（断网、DNS 失败、TLS 握手失败、连接重置、CORS 或 CSP 阻断），统一归类为 `network`。依据 WHATWG Fetch 规范，平台故意对上述故障返回不透明 `TypeError`，JS 无法可靠细分具体传输子因，不得通过匹配引擎英文消息文本伪造细分归类；
   - **HTTP 非预期状态（`http`）**：不得将所有非 `200` 一概视为错误（如 `201`、`204` 依契约判定）；但对要求返回 JSON 响应体的接口，必须显式校验 `response.ok`（`200–299`）并拒绝 `204`、`205`、`304` 等 _null body status_；
   - **响应体读取失败（`body-read`）**：收到预期 HTTP 响应后，单独执行 `await response.text()` 读取响应体；若流中断或 body 不可用抛出非中止异常，归类为 `body-read`，**不得将其误报为“非法 JSON”**；
   - **JSON 语法错误（`invalid-json`）**：响应体完整读出后单独执行 `JSON.parse(rawText)`，解析失败归类为 `invalid-json`；
   - **数据结构与业务不变量不符（`invalid-contract`）**：先视为 `unknown`，经分层的运行期解析器校验后再进入状态层：
     - **JSON Schema 契约层**（`json-schema-draft-07-validation`、`ajv-json-schema-minlength`、`ajv-ucs2length-source`）：完整覆盖 `schemas/rule-detail.schema.json` 与 `schemas/rule-index.schema.json` 的全部必填字段、正则/枚举、`additionalProperties: false` 与 `minLength`；其中 `minLength` 必须按 **Unicode 码点**计数（遵循 JSON Schema Draft-07 §6.3.2，并与仓库锁定的 Ajv 8.20.0 默认 `ucs2length` 精确对齐），**禁止使用 JavaScript `String.length`（UTF-16 码元计数）代替 Schema 字符长度**，也不按字素簇合并，不静默做 Unicode 归一化或删改原始文本；
     - **凌霄版额外业务约束层**（`lx-engineering-policy`，并在源文档校验 `scripts/lib/rule-validator.mjs`、生成器 `scripts/lib/generator-core.mjs` 与运行时 `examples/rule-explorer/src/contracts.ts` 三端同步执行）：拒绝纯空白字符串（含 ASCII 空白、全角空格 `U+3000` 等，覆盖 `verification.checkers[].ruleKey` 等标识与文本字段）且要求带长度阈值字段 `trim()` 后的有效内容仍达到至少对应阈值个 Unicode 码点（例如 `titleZh`/`titleEn` 至少 4、`summaryEn` 至少 12、`chapterTitleZh`/`domainNameZh` 至少 2、`sections.*` 至少 10），同时校验索引 ID 唯一性、`compactId`/`detailPath` 规范对齐、非负整数 `levelCounts` 实际分布对齐，以及详情 `payload.id === expectedRuleId`。
2. **禁止仅用 TypeScript 的 `as` 类型断言替代运行时校验**；任何正式 JSON Schema 判为无效的数据**不得**由运行期解析器接受，也不得为了迁就宽松解析器而削弱正式 Schema；同时任何违反额外非空白业务约束的源数据必须在生成阶段即被拒绝，确保合法生成产物在运行时与浏览器中均可稳定加载。

#### 正例

以下代码节选自本仓生产实现 `examples/rule-explorer/src/loader.ts` 中的 `fetchJsonChecked` 与 `fetchRuleDetailChecked`（仅省略端点路径适配器 `resolveEndpointUrl` 与 `createHttpRuleDataLoader`），并直接调用 `examples/rule-explorer/src/contracts.ts` 的生产详情解析器 `parseRuleDetailDocument`（按 Unicode 码点执行 Schema `minLength` 与凌霄版非空白业务约束；`tests/unit/contracts.test.ts` 会从生成的本规则 JSON 直接提取并编译执行本段正例，验证其阶段错误分类与 **11 个详情字段位置** 的边界行为与生产 `fetchRuleDetailChecked` 一致；其余 **5 个索引字段位置** 与索引业务不变量由同测试文件直接调用生产 `parseRuleIndexDocument` 独立覆盖，生产详情与索引解析器合计覆盖全部 16 个长度阈值字段位置）：

```ts
import { RULE_ID_RE, parseRuleDetailDocument } from './contracts.js';
import { RuleDataError, type RuleDetailDocument } from './types.js';

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === 'AbortError'
    : error instanceof Error && error.name === 'AbortError';
}

function getAbortReason(signal: AbortSignal, fallbackCause?: unknown): unknown {
  if (signal.reason !== undefined) {
    return signal.reason;
  }
  if (fallbackCause !== undefined) {
    return fallbackCause;
  }
  return new DOMException('The operation was aborted.', 'AbortError');
}

export async function fetchJsonChecked(
  fetchImpl: FetchLike,
  url: string,
  init?: RequestInit,
  targetId?: string
): Promise<unknown> {
  // 阶段 1：Request 构造（WHATWG Fetch #dom-global-fetch Step 2，不依赖英文错误消息正则）
  let request: Request;
  try {
    request = new Request(url, init);
  } catch (cause) {
    throw new RuleDataError(
      'request-error',
      targetId
        ? `构造规则 ${targetId} 详情请求失败：请求地址、方法、头或参数非法`
        : '构造规则索引请求失败：请求地址、方法、头或参数非法',
      { targetId, cause }
    );
  }

  // 阶段 2：预中止检查（WHATWG Fetch #dom-global-fetch Step 4，保留自定义 abort reason）
  const signal = init?.signal ?? request.signal;
  if (signal.aborted) {
    throw getAbortReason(signal);
  }

  // 阶段 3：发起请求（Fetch 标准对断网/DNS/TLS/CORS/CSP 统一以不透明 TypeError 拒绝，无法可靠细分）
  let response: Response;
  try {
    response = await fetchImpl(request);
  } catch (cause) {
    if (signal.aborted) {
      throw getAbortReason(signal, cause);
    }
    if (isAbortError(cause)) {
      throw cause;
    }
    if (cause instanceof RuleDataError) {
      throw cause;
    }
    throw new RuleDataError(
      'network',
      targetId
        ? `请求发送或传输失败，无法获取规则 ${targetId} 详情`
        : '请求发送或传输失败，无法获取规则索引',
      { targetId, cause }
    );
  }

  // 阶段 4：HTTP 状态契约（本应用 JSON 接口要求 HTTP 2xx 且有响应体，显式拒绝 204/205/304）
  if (
    !response.ok ||
    response.status === 204 ||
    response.status === 205 ||
    response.status === 304
  ) {
    throw new RuleDataError(
      'http',
      targetId
        ? `规则 ${targetId} 详情请求返回非预期 HTTP 状态 ${response.status}`
        : `规则索引请求返回非预期 HTTP 状态 ${response.status}`,
      { httpStatus: response.status, targetId }
    );
  }

  // 阶段 5：读取响应体文本（分离流中断 TypeError 与后续 JSON 语法 SyntaxError，同时保留中止语义）
  let rawText: string;
  try {
    rawText = await response.text();
  } catch (cause) {
    if (signal.aborted) {
      throw getAbortReason(signal, cause);
    }
    if (isAbortError(cause)) {
      throw cause;
    }
    throw new RuleDataError(
      'body-read',
      targetId
        ? `读取规则 ${targetId} 详情响应体失败（连接中断或响应流异常）`
        : '读取规则索引响应体失败（连接中断或响应流异常）',
      { targetId, cause }
    );
  }

  // 阶段 6：JSON 语法解析
  try {
    return JSON.parse(rawText) as unknown;
  } catch (cause) {
    throw new RuleDataError(
      'invalid-json',
      targetId
        ? `规则 ${targetId} 详情响应不是合法的 JSON 格式`
        : '规则索引响应不是合法的 JSON 格式',
      { targetId, cause }
    );
  }
}

export async function fetchRuleDetailChecked(
  fetchImpl: FetchLike,
  url: string,
  expectedRuleId: string,
  signal?: AbortSignal
): Promise<RuleDetailDocument> {
  if (!RULE_ID_RE.test(expectedRuleId)) {
    throw new RuleDataError('request-error', `请求的规则编号格式非法：${expectedRuleId}`, {
      targetId: expectedRuleId
    });
  }
  // 调用层为整个 JSON 请求设限，读取及解析结束后再释放资源。
  const controller = new AbortController();
  const cancel = () => controller.abort(signal?.reason);
  if (signal?.aborted) throw signal.reason;
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(
    () => controller.abort(new DOMException('详情加载超时', 'TimeoutError')),
    8_000
  );
  try {
    const payload = await fetchJsonChecked(
      fetchImpl,
      url,
      { signal: controller.signal },
      expectedRuleId
    );
    return parseRuleDetailDocument(payload, expectedRuleId);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
```

#### 反例

```ts
export async function fetchRuleDetailUnsafe(url: string): Promise<RuleDetailDocument> {
  // 违规一：未分出 Request 构造阶段，且忽略 AbortSignal 自定义 reason
  const response = await fetch(url);
  // 违规二：未检查 response.ok 与 204/205/304 无响应体边界
  // 违规三：未分离读流错误与 JSON 语法错误，且仅靠 TypeScript as 断言跳过完整 Schema 约束与 ID 匹配校验
  const data = (await response.json()) as RuleDetailDocument;
  return data;
}
```

#### 例外与检查边界

- 明确约定返回 `204 No Content`（如删除成功）、`205 Reset Content` 或 `304 Not Modified` 的接口，应由契约显式放行对应状态码并跳过 JSON 体解析。
- 经构建工具静态打包内联进代码且已有构建期 Schema 校验的本地常量，不属于运行期外部网络响应；但通过同源 HTTP 请求按需读取的静态 JSON（如本仓 `index.json` 与 `rules/<id>.json`）仍属于外部响应，必须遵守本条。

- **静态类型检查（`type`）**：`tsconfig.app.json`（`strict: true`）配合 `examples/rule-explorer/src/contracts.ts` 与 `loader.ts`，在编译期防止未收窄的 `unknown` 响应载荷直接流入业务状态与视图层。
- **单元测试与文档正例编译执行（`unit`）**：
  - `tests/unit/contracts.test.ts` 直接调用生产详情解析器 `parseRuleDetailDocument`（覆盖 **11 个详情字段位置**）与生产索引解析器 `parseRuleIndexDocument`（覆盖 **5 个索引字段位置**），合计覆盖全部 **16 个**长度阈值字段位置的 Ajv 8.20.0 `minLength` Unicode 码点边界、非空白业务约束与业务不变量；同时从生成的 `generated/explorer/rules/FE-API-001.json` 提取并编译执行本条正例（仅调用详情加载函数 `fetchRuleDetailChecked`），验证其阶段错误分类与上述 **11 个详情字段位置** 与生产实现一致（本条详情正例不直接覆盖 5 个索引字段位置）。
  - `tests/unit/handbook-validation.test.ts` 验证 `scripts/lib/rule-validator.mjs` 与 `scripts/lib/generator-core.mjs` 在源文档校验和生成阶段同步拒绝非空白业务长度违规（含纯空白 `verification.checkers[].ruleKey` 等字段），并与运行时解析器保持双向一致。
- **真实浏览器测试（`browser`）**：
  - **正常真实生成文件加载**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Playwright Chromium（无网络 Mock，默认 `Desktop Chrome` `1280×720` 视口及 `1280px`/`320px` 响应式重排用例）中通过同源 HTTP 加载项目实际生成的 `index.json` 与全部正式规则 `rules/*.json`；
  - **双视口受控异常注入与重试恢复（`320px` 与 `1280px`）**：`tests/e2e/rule-explorer.async.spec.ts` 在 `320px` 与 `1280px` 双视口分别向索引与 `FE-API-001` 详情注入补充平面非法长度标题（`"𠮷规则"`、`"😀😀"`），验证拒绝展示且不保留为有效状态，并在真实重试收到合法响应后恢复显示；
  - **默认视口受控异常注入与重试恢复（`Desktop Chrome` `1280×720`）**：同文件在默认视口验证初始索引 HTTP 500、重复 ID 索引、普通短标题（`"X"`）索引与 `FE-API-001` 详情、以及 `FE-API-001` 详情 HTTP 500 的拒绝展示、上下文保留与点击/键盘重试恢复；
  - **默认视口受控异常注入——仅验证错误归类与拒绝（`Desktop Chrome` `1280×720`）**：同文件在默认视口验证含未声明额外字段的 `FE-JS-001` 详情（`additionalProperties: false`）、非法 JSON、HTTP 204、HTTP 200 响应体流读取中断与目标 ID 错配响应的错误分类与拒绝展示（上述 5 项用例聚焦错误归类与拒绝，未逐项扩展双视口或重试恢复断言）。
- **人工评审边界（`manual`）**：静态类型检查与现有单元/浏览器测试无法自动识别外部业务接口是否遗漏特定状态码或跨字段领域语义，仍需结合接口契约文档评审。

#### 人工评审要点

- 确认 fetch 封装通过显式 new Request(url, init) 阶段而非浏览器/Node 英文错误消息正则区分请求构造错误与传输拒绝
- 确认传入自定义 AbortSignal.abort(reason) 时原样保留 reason，不会误报为网络中断或非法请求
- 确认运行时解析器按 Unicode 码点（与 Ajv 8.20.0 minLength 一致，不用 String.length UTF-16 码元计数）拒绝正式 JSON Schema 判为无效的数据（含 minLength、additionalProperties: false 与嵌套字段），且未用 response.json() as DomainType 绕过校验
- 确认源文档校验与生成器同步执行“trim 后至少 N 个非空白 Unicode 码点”等额外业务约束，不会产出客户端拒绝加载的派生 JSON
- 确认接口契约允许无响应体（如 204/205）时不会无条件解析 JSON，而要求 JSON 的接口显式拒绝 204/205/304

---

### FE-API-002【强制】非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试

- **English**: Guard non-idempotent write operations against duplicate submission, enforce explicit timeouts, and forbid blind retries
- **Summary**: Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：ssr / client-runtime / test；语言：typescript / javascript（ES2022+ / TypeScript 6.0）；场景：创建订单、扣款支付、提交审批、发券等非幂等写接口；慢网响应头/响应体超时中断、调用方主动取消与可重试读请求/真幂等写请求分级策略
- **验证与门禁**：单元测试 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-001`、`FE-ASYNC-001`、`FE-UX-002`

#### 正文规定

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
   - **取消等待不撤销业务写入**。调用前信号已中止则不发请求。调用传输层后停止等待，服务端可能已写入，必须保留原始 `reason` 并提示结果未确认。

**区分按钮解锁和业务可重发。** 订单超时后允许回到可操作界面，但结果不明时先提供按业务流水查询的入口。若查询仍在处理，保留原意图与核对入口。只有服务端明确支持同一意图幂等重放时才按契约复用原键和原载荷。用户改了商品或数量后要重新确认。

#### 正例

本示例约定 `201` 配 `{ accepted: true, orderId }` 确认创建，`orderId` 为非空白字符串。服务端保证库存不足时在写入前返回 `422` 配 `{ accepted: false, code: "OUT_OF_STOCK", message }`，`message` 为非空白字符串。两种回执均为封闭结构。示例约定幂等键去除首尾空白后至少 8 个字符才可用于受控重试，这个长度是示例约束。其他组合先核实。示例提交器按表单生命周期创建，保存已用键对应的请求正文以阻止同键换载荷。新意图须换键，即便正文相同。仅在服务端幂等承诺有效期内、原意图和正文均不变时，调用方才可按策略受控重试。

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
  fetchImpl: FetchLike = globalThis.fetch
): Promise<{ readonly response: Response; readonly rawText: string }> {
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
    stage = 'body';
    const rawText = await Promise.race([response.text(), stopped]);
    return { response, rawText };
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
      readonly safeToRetryWithSameKey: false;
      readonly message: string;
    }
  | { readonly status: 'aborted'; readonly reason: unknown; readonly message: string };

export interface OrderSubmitOptions {
  readonly timeoutMs?: number;
  readonly fetchImpl?: FetchLike;
  /** 仅当服务端明确契约化实现了真幂等存储校验时才可设为 true，绝不能仅凭请求头存在推断 */
  readonly serverIdempotencyGuaranteed?: boolean;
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
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const serverIdempotencyGuaranteed = options.serverIdempotencyGuaranteed === true;
  const intents = new Map<string, string>();
  let inFlight = false;

  return {
    isInFlight: () => inFlight,

    async submit(payload, callOptions = {}): Promise<OrderSubmissionResult> {
      // 合规一：首个 await 之前同步加锁，拦截快速双击、连按 Enter 与程序化重入
      if (inFlight) {
        return { status: 'duplicate-blocked', message: '订单正在提交中，请勿重复点击' };
      }

      const externalSignal = callOptions.signal;
      if (externalSignal?.aborted) {
        return {
          status: 'aborted',
          reason: externalSignal.reason,
          message: '提交已在发起前取消'
        };
      }

      const trimmedKey = callOptions.idempotencyKey?.trim() ?? '';
      const safeToRetryWithSameKey = serverIdempotencyGuaranteed && trimmedKey.length >= 8;

      inFlight = true;
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        const body = JSON.stringify(payload);
        if (trimmedKey.length > 0) {
          if (intents.has(trimmedKey) && intents.get(trimmedKey) !== body) {
            return { status: 'intent-conflict', message: '提交内容已变更，新意图请使用新键' };
          }
          intents.set(trimmedKey, body);
          headers['Idempotency-Key'] = trimmedKey;
        }

        const { response, rawText } = await fetchAndReadTextWithTimeout(
          submitUrl,
          {
            method: 'POST',
            headers,
            body,
            redirect: 'error',
            signal: externalSignal
          },
          timeoutMs,
          fetchImpl
        );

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

        // 合规三：状态码和回执必须成对核验；204 或其他非预期 2xx 不能盲目视作确认创建
        if ((response.status !== 201 && response.status !== 422) || rawText.trim().length === 0) {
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
        // 合规四：优先区分调用方主动取消并原样保留 reason
        if (externalSignal?.aborted) {
          return {
            status: 'outcome-uncertain',
            cause: 'caller-abort',
            reason: externalSignal.reason,
            safeToRetryWithSameKey: false,
            message: '已停止等待，订单提交结果未确认，请先核实订单记录，切勿重复提交'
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

#### 反例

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

#### 例外与检查边界

- 服务端已明确契约化实现并校验 `Idempotency-Key`（同键同载荷复用结果、同键异载荷拒绝冲突）的写接口，在保证同一提交意图复用同一幂等键的前提下，允许按退避策略执行受控重试，但仍必须保留同步防重入保护与单次超时上限。
- 长连接与大体积传输（SSE、WebSocket、文件分片上传、大文件流式下载）不应使用短固定总请求超时，而应拆分为首字节/响应头超时、单分片超时或心跳空闲超时，并向用户提供主动取消通道。
- 纯只读幂等查询（如 `Rule Explorer` 与 Angular 样板的 `GET index.json`）不涉及非幂等重复写入资损风险，但常规读接口仍须设置显式超时边界与过期结果防护（参见 `FE-ASYNC-001`）。

让服务端完成写入后中断回执。检查页面没有宣布失败并诱导再买一次，恢复后查到原订单且权威记录只有一笔。仅统计点击次数无法证明服务端去重。

- **自动化正例实测与样板校验（`partial`）**：
  - `tests/unit/doc-examples.test.ts` 直接提取并执行本条正例，逐项验证 `201` 确认成功、`204` 非预期空响应、`422` 配合约定的库存拒绝回执、冲突回执与未约定 `4xx`、`503` 及不确定 `5xx`、连接断开、响应头超时、响应体慢读超时、本地 HTTP 服务先记录写入再于等头和读体阶段取消、发起前取消零请求、原始原因和监听清理、并发重复提交拦截、失败后解锁、具备/不具备服务端幂等契约时的 `safeToRetryWithSameKey` 区分以及后续新意图恢复；
  - 本仓 `Rule Explorer`（`examples/rule-explorer/src/loader.ts`）与四大框架样板分别针对只读拉取超时、提交防重入锁定及表单/API 契约进行了对齐实现与真实 Chromium 验证。
- **人工评审边界**：静态代码分析无法自动证实远端服务端接口是否真正实现了幂等存储与并发唯一约束，必须在跨端接口契约评审与联调测试中核实。

#### 人工评审要点

- 核查所有非幂等写操作是否在首个 await 之前设置同步逻辑层在途锁（inFlight），且在 finally 中可靠释放，不只依赖延迟生效的按钮 disabled 样式
- 核查网络请求封装是否明确界定了响应头超时与整次请求/响应体读取超时范围，并在响应体读取结束的 finally 中释放定时器与外部 AbortSignal 监听器
- 核查无服务端幂等契约保障的 POST 遇到 503、其他 5xx、连接断开、超时或不符合接口契约的 204/畸形 2xx 时，是否归类为“结果未确认”并引导先核查状态，绝不误报为“确定已拒绝”或诱导盲重试
- 核查使用 Idempotency-Key 时是否以明确服务端幂等契约（而非仅凭存在请求头）作为重试前提，且同一意图复用同键、修改内容/新意图更换新键

---

### FE-ASYNC-001【强制】过期异步结果不得覆盖当前有效状态

- **English**: Prevent stale asynchronous responses from overwriting active view state
- **Summary**: In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state.
- **适用作用域**：宿主：browser / universal；阶段：client-runtime / test；语言：typescript / javascript（ES2022+）；场景：单视图展示最近一次有效选择或查询结果的异步加载；详情面板快速切换、搜索联想与筛选刷新
- **验证与门禁**：单元测试 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-001`、`FE-UX-001`、`FE-TEST-001`

#### 正文规定

在“当前视图只应展示最近一次有效选择或查询结果”的前端异步场景中，状态控制逻辑**必须保证过期请求不能污染当前有效状态**：

1. **过期成功不得覆盖新结果**：请求 A 先发、请求 B 后发，若 B 先成功并展示，A 随后返回时必须丢弃 A 的数据，页面保持展示 B。
2. **过期失败不得覆盖新成功**：请求 B 已成功展示后，旧请求 A 随后失败（网络错误或 HTTP 错误）时，不得清除 B 的内容或弹出 A 的错误态。
3. **过期收尾不得关闭新加载态**：请求 B 仍在加载中，旧请求 A 先结束（无论成功、失败还是中止）时，不得将当前加载指示器置为完成。
4. **清空或取消后不得回填**：用户在请求 A 在途期间清空选择、重置筛选或关闭详情视图后，A 随后返回不得重新填充已清空的区域。
5. **重复选择同项不得混淆代次（A -> B -> A）**：用户先选 A、切到 B、再切回 A 时，早期 A 的迟到响应不得冒充第二次 A 请求的结果；必须使用单调递增的请求序号或等效的独立代次令牌识别，而不能仅凭“返回的 ID 等于当前选中 ID”放行。
6. **区分取消优化与过期保护**：可以使用 `AbortController` 及时取消旧请求以节省带宽，但**不得仅依赖取消动作**——必须同时在状态提交点校验当前有效请求令牌，覆盖底层无法取消或取消过晚的情况。

`FE-VUE-002` 中每次侦听回调各自创建的 `active` 也可充当代次令牌。条件是新一轮开始前与作用域退出时使上一轮永久失效，且成功、失败、收尾均验证本轮令牌。多轮共享一个可重新置真的标志会让早期请求再次生效。单独调用取消 API 同样不足以证明代次正确。

**把一次查询的所有可见结果放在同一代。** 筛选、排序、页码或身份任一变化都可能使旧结果失效。响应头到达后，解析正文和补充查询仍可能耗时。在最后一次等待之后、写入列表、总数、错误、忙碌状态或播报之前重新校验代次。

#### 正例

下面的守卫只管理请求代次和界面状态。传入的 `fetcher` 若读取普通 JSON，须按 `FE-API-002` 在请求层设置覆盖等头和读体的截止时间，并转发守卫传入的取消信号。即便目标不变也应能超时退出，再次调用 `load` 可重试。

```ts
export class LatestDetailGuard<T> {
  private activeToken = 0;
  private controller: AbortController | null = null;
  public loading = false;
  public data: T | null = null;
  public error: string | null = null;

  public async load(fetcher: (signal: AbortSignal) => Promise<T>): Promise<void> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;

    // 单调递增令牌：即使 A -> B -> A 再次选择同一 ID，也能区分新旧请求
    const token = ++this.activeToken;
    this.loading = true;
    this.error = null;

    try {
      const nextData = await fetcher(controller.signal);
      if (token !== this.activeToken) return;
      this.data = nextData;
      this.error = null;
    } catch (err) {
      if (token !== this.activeToken) return;
      this.error = err instanceof Error ? err.message : '加载失败';
    } finally {
      // 仅当本请求仍是最新有效请求时才结束加载态
      if (token === this.activeToken) {
        this.loading = false;
        this.controller = null;
      }
    }
  }

  public clear(): void {
    this.activeToken += 1;
    this.controller?.abort();
    this.controller = null;
    this.loading = false;
    this.data = null;
    this.error = null;
  }
}
```

#### 反例

```ts
export class UnsafeDetailLoader<T> {
  public selectedId: string | null = null;
  public loading = false;
  public data: T | null = null;
  public error: string | null = null;

  public async load(id: string, fetcher: () => Promise<T>): Promise<void> {
    this.selectedId = id;
    this.loading = true;
    try {
      const nextData = await fetcher();
      // 违规一：未校验请求代次，旧 A 晚到会覆盖 B；即便仅判断 id === selectedId 也无法防御 A->B->A
      this.data = nextData;
      this.error = null;
    } catch {
      // 违规二：旧请求失败会覆盖当前新成功视图
      this.error = '加载失败';
    } finally {
      // 违规三：旧请求先结束会提前关闭当前仍在进行的加载状态
      this.loading = false;
    }
  }
}
```

#### 例外与检查边界

- **严禁将“最后一次请求优先”规定为所有异步请求的通用模式**。对于多文件并发上传、队列式批量提交、彼此独立的卡片局部刷新或需要严格顺序落盘的写操作，应采用独立任务标识、串行队列或乐观锁版本控制，而非丢弃前序请求结果。

先查 A，再查 B，最后再查 A。让最早的 A 在最后一次 A 解析期间失败，再交换成迟到成功。新 A 的加载指示须保持到它自己结束，列表和总数只能来自新 A。

- **确定性单元测试（`unit`）**：`tests/unit/async-controller.test.ts` 直接测试生产控制器 `examples/rule-explorer/src/controller.ts`，使用可控 Promise 构造无法取消/取消过晚条件下的全部 6 个场景（A 先发 B 后发 B 先成 A 后成、A 随后失败、A 先结束不关 B 加载态、清空后 A 迟到、失败保留上下文并重试、A-B-A 连续切换）。
- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.async.spec.ts` 通过 Playwright 网络拦截显式控制请求到达与放行顺序，在真实 Chromium 中验证最终展示内容、加载态与清空态。
- **人工评审边界（`manual`）**：静态工具无法自动识别某次异步请求是否属于单视图最新结果语义，需在评审时核对并发业务语义与所有状态写回点。

#### 人工评审要点

- 确认状态更新前同时核对请求序号或等效的独立代次令牌，而非仅比较实体 ID（防止 A -> B -> A 连续切换时早期 A 冒充新 A）
- 确认 catch 与 finally 分支同样受当前请求代次守卫，避免旧请求失败覆盖新成功结果或错误关闭新请求的加载态
- 确认用户清空选择、关闭面板或切换路由时使旧令牌失效并取消在途请求，阻断迟到响应回填

---
