<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 12 网络请求、API 契约与异步竞态治理

> 本切片由《现代前端开发手册（凌霄版）v1.0.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **10** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-API-001` | 【强制】 | 12 | 使用外部响应数据前验证 HTTP 结果及数据契约 | 类型检查 + 单元测试 + 浏览器测试 + 人工评审 |
| `FE-API-002` | 【强制】 | 12 | 非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试 | 静态检查 + 单元测试 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） |
| `FE-API-003` | 【强制】 | 12 | 让筛选、排序与翻页共用同一查询条件 | 人工评审 |
| `FE-API-004` | 【强制】 | 12 | 往返保留标识、金额、枚举和空值的业务含义 | 人工评审 |
| `FE-API-005` | 【强制】 | 12 | 区分认证失效与权限拒绝，阻止跨身份重放 | 人工评审 |
| `FE-API-006` | 【强制】 | 12 | 批量写入逐项核对，单独恢复失败项 | 人工评审 |
| `FE-API-007` | 【强制】 | 12 | 上传按文件跟踪，区分传输、处理与可用 | 人工评审 |
| `FE-API-008` | 【强制】 | 12 | 交付下载前核对响应，移除入口时回收对象 URL | 浏览器测试 + 人工评审 |
| `FE-API-009` | 【推荐】 | 12 | 离线写操作先入持久队列，重连后逐项对账再清队 | 单元测试 + 人工评审 |
| `FE-ASYNC-001` | 【强制】 | 12 | 过期异步结果不得覆盖当前有效状态 | 单元测试 + 浏览器测试 + 人工评审 |

## 第 12 章 网络请求、API 契约、异常处理与前后端协同

<a id="fe-api-001"></a>

### FE-API-001【强制】使用外部响应数据前验证 HTTP 结果及数据契约

- **English**: Validate HTTP outcomes and runtime data contracts before consuming external responses
- **Summary**: Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status and media type checks, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：ssr / client-runtime / test；语言：typescript / javascript（ES2022+ / TypeScript 6.0 (strict)）；场景：Fetch API 与外部 JSON 接口响应消费；同源静态索引与按需详情 JSON 读取
- **验证与门禁**：类型检查 + 单元测试 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-TS-001`、`FE-ASYNC-001`、`FE-UX-001`、`FE-API-004`、`FE-API-005`、`FE-API-008`、`FE-API-002`、`FE-JS-001`

#### 正文规定

先核对端点允许的 HTTP 状态、媒体类型和空体约定，再解析载荷、校验业务字段及其关系。把解析后的业务结果交给页面。`200` 可能携带业务拒绝，`202` 可能只表示任务已受理。清单为空、校验不通过、暂未完成和明确成功，必须有各自的判定依据。下载按 `FE-API-008` 处理。

1. 使用 `fetch()` 消费外部数据时，**必须依据 WHATWG Fetch 与 DOM 规范中可可靠观察的执行阶段分层处理错误**，禁止依赖浏览器或 Node 英文错误消息正则作为平台契约（下列错误分类标识为凌霄版工程约定，非 WHATWG 强制枚举）：
   - **请求构造与参数错误（`request-error`）**：先校验业务参数（如规则编号格式），再显式执行 `new Request(url, init)`。在 Request 构造阶段抛出的异常（非法 URL 如 `http://[`、禁用或非法 HTTP 方法如 `TRACE`/`BAD METHOD`、`GET`/`HEAD` 携带 `body`、非法请求头等）统一归类为 `request-error`；
   - **主动取消（保留 `AbortSignal` 原始 `reason`）**：按 WHATWG Fetch `#dom-global-fetch` 步骤，在 `new Request(...)` 之后、发包之前及 `fetch()`/`response.text()` 异常分支检查 `signal.aborted`，原样上抛 `signal.reason`（支持 `AbortSignal.abort(new Error('...'))`、字符串等任意自定义 reason 以及默认 `AbortError`），**禁止将自定义 abort reason 误报为网络故障或请求构造错误**；
   - **请求发送与传输失败（`network`）**：`new Request(url, init)` 成功且未中止的前提下，`fetch(request)` 仍以非中止异常拒绝时（断网、DNS 失败、TLS 握手失败、连接重置、CORS 或 CSP 阻断），统一归类为 `network`。依据 WHATWG Fetch 规范，平台故意对上述故障返回不透明 `TypeError`，JS 无法可靠细分具体传输子因，不得通过匹配引擎英文消息文本伪造细分归类；
   - **HTTP 非预期状态（`http`）**：不得将所有非 `200` 一概视为错误（如 `201`、`204` 依契约判定）；但对要求返回 JSON 响应体的接口，必须显式校验 `response.ok`（`200–299`）并拒绝 `204`、`205`、`304` 等 _null body status_；
   - **媒体类型不合约（`invalid-contract`）**：状态通过后、读体前按接口契约检查 `Content-Type`：契约声明的媒体类型（含 `+json` 后缀类型）与参数白名单须逐项核对，缺头或不合约即拒绝，即使字节恰好是合法 JSON 也不能展示或缓存。参数是否允许、允许哪些值由各接口契约决定，不是通用通则。
   - **响应体读取失败（`body-read`）**：收到预期 HTTP 响应后，单独执行 `await response.text()` 读取响应体；若流中断或 body 不可用抛出非中止异常，归类为 `body-read`，**不得将其误报为“非法 JSON”**；
   - **JSON 语法错误（`invalid-json`）**：响应体完整读出后单独执行 `JSON.parse(rawText)`，解析失败归类为 `invalid-json`；
   - **数据结构与业务不变量不符（`invalid-contract`）**：先视为 `unknown`，经分层的运行期解析器校验后再进入状态层：
     - **契约层**：用接口的正式契约（JSON Schema 或等效运行期解析器）完整校验必填字段、类型、正则/枚举与是否允许额外字段；长度约束的计数口径（码点/码元/字素簇）必须与契约定义一致并写明，**禁止用与契约口径不同的计数方式代替**，不静默做 Unicode 归一化或删改原始文本；
     - **业务不变量层**：在契约层之上校验跨字段关系（如返回标识与请求目标一致、集合内标识唯一、汇总数与明细对齐、纯空白不算有效内容），这类约束属于各产品自己的业务规则，须在契约或代码中显式登记，不得冒充通用标准。

   > **样板专属约束（Rule Explorer，仅本仓样板适用，不是通用强制条款）**：`index.json` 与 `rules/<id>.json` 只接受 `application/json`，可带一个 `charset=utf-8` 参数（值可加双引号，大小写不敏感），缺头、其他类型或额外参数均拒绝；两个读取入口用 `cache: 'no-store'`。契约文件为 `schemas/rule-detail.schema.json` 与 `schemas/rule-index.schema.json`（`additionalProperties: false`）；`minLength` 按 Unicode 码点计数（JSON Schema Draft-07 §6.3.2，与本仓锁定 Ajv 8.20.0 默认 `ucs2length` 对齐），禁止用 `String.length` 代替。额外业务约束：拒绝纯空白字符串（含 `U+3000`），带长度阈值字段 `trim()` 后仍须达到阈值个码点（共 16 个字段位置，如 `titleZh`/`titleEn` 至少 4、`summaryEn` 至少 12），并校验索引 ID 唯一、`compactId`/`detailPath` 对齐、`levelCounts` 分布对齐与 `payload.id === expectedRuleId`；该约束在源文档校验、生成器与运行时解析器三端同步执行。下游项目只应借鉴分层方法，不得把上述文件名、正则与阈值当作通用要求。

2. **禁止仅用 TypeScript 的 `as` 类型断言替代运行时校验**；任何正式 JSON Schema 判为无效的数据**不得**由运行期解析器接受，也不得为了迁就宽松解析器而削弱正式 Schema；同时任何违反额外非空白业务约束的源数据必须在生成阶段即被拒绝，确保合法生成产物在运行时与浏览器中均可稳定加载。

#### 原因与典型错误后果

按 WHATWG Fetch 标准（`2.2.3 Statuses`、`5.3 Body mixin`、`5.4 Request class`、`5.5 Response class`、`5.6 Fetch methods`）与 WHATWG DOM 标准（`AbortSignal`）：

- `fetch(input, init)` 在发包前第一步就会调用 `new Request(input, init)`；若不显式分出 `Request` 构造阶段，而是把 `fetch()` 抛出的所有 `TypeError` 用英文错误消息正则去猜“是不是 URL 或方法错了”，会因不同浏览器/Node 版本的英文文案差异产生误判（例如遗漏 `TRACE` 或非法方法名），把调用方编程错误混成“网络异常”；
- `AbortSignal.abort(new Error('test'))` 产生的拒绝原因是一个普通 `Error`（`name === 'Error'` 而非 `'AbortError'`）；若仅检查 `error.name === 'AbortError'` 而忽略 `signal.aborted` / `signal.reason`，会把正常取消误报为网络故障；
- 收到 `404` 或 `500` 时 `fetch()` 仍会 resolve，而 `204`/`205`/`304` 属于无响应体状态，直接 `response.json()` 会混入语法错或空体错；
- 调用 `response.json()` 会把流读取中断（`TypeError`）与字节流非法 JSON（`SyntaxError`）耦合在同一步；
- TypeScript 的 `as RuleDetailDocument` 在编译后完全擦除；若运行时长度校验误用 `String.length`（UTF-16 码元数），包含补充平面字符的 `"𠮷规则"`（3 码点、UTF-16 长度 4）或 `"😀😀"`（2 码点、UTF-16 长度 4）会被 Ajv Schema 拒绝却被运行时误接受；反之，若只在客户端追加 `trim()` 非空白长度约束而未在源文档与生成器同步校验，带前导空格的 `" 规则检"`（原始 4 码点、trim 后 3 码点）会通过生成阶段却在浏览器运行期加载失败。

#### 正例

下例改编自本仓 `examples/rule-explorer/src/loader.ts`（样板实现，依赖仓内 `parseRuleDetailDocument`，不可直接移植；可移植的最小解析器形态见代码块末尾 `parseMinimalDetail`）。超时用竞速停等实现（与 `FE-API-002` 同一口径）：即使传输层忽略取消信号，调用方也会在截止时间停止等待，但底层请求可能仍在继续，写操作的结果未确认判定仍按 `FE-API-002`。取消判定统一以 `signal.aborted`/`signal.reason` 为准，不以错误名为 `AbortError` 单独判定——非本信号产生的 `AbortError` 不得冒充本次取消。索引和详情都在调用 `fetchJsonChecked` 时指定 `cache: 'no-store'`，下方以详情为例。`fetchImpl` 不要裸传 `globalThis.fetch`：浏览器里未绑定的 `fetch` 会抛 Illegal invocation，传包装函数 `(...args) => globalThis.fetch(...args)`（与 FE-API-002 一致）；Node 环境的 `new Request` 须传绝对 URL，相对 URL 会在构造阶段归 `request-error`。样板实际在加载器内控制总超时并区分等头和读体。示例直接调用 `examples/rule-explorer/src/contracts.ts` 的生产详情解析器 `parseRuleDetailDocument`（按 Unicode 码点执行 Schema `minLength` 与凌霄版非空白业务约束；`tests/unit/contracts.test.ts` 会从生成的本规则 JSON 直接提取并编译执行本段正例，验证其阶段错误分类与 **11 个详情字段位置** 的边界行为与生产 `fetchRuleDetailChecked` 一致；其余 **5 个索引字段位置** 与索引业务不变量由同测试文件直接调用生产 `parseRuleIndexDocument` 独立覆盖，生产详情与索引解析器合计覆盖全部 16 个长度阈值字段位置）：

```ts
import { RULE_ID_RE, parseRuleDetailDocument } from './contracts.js';
import { RuleDataError, type RuleDetailDocument } from './types.js';

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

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
    // 非本信号产生的 AbortError 不在此冒充取消，按传输失败归类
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

  // 两个静态端点只接受 application/json，可附一个 UTF-8 charset 参数。
  const contentType = response.headers.get('Content-Type');
  if (
    !contentType ||
    !/^application\/json(?:[ \t]*;[ \t]*charset=(?:utf-8|"utf-8"))?$/i.test(contentType)
  ) {
    // 放弃未读流，清理失败不应覆盖原始契约错误。
    response.body?.cancel().catch(() => undefined);
    const target = targetId ? `规则 ${targetId} 详情` : '规则索引';
    throw new RuleDataError('invalid-contract', `${target}的 Content-Type 缺失或不符合 JSON 契约`, {
      targetId
    });
  }

  // 阶段 5：读取响应体文本（分离流中断 TypeError 与后续 JSON 语法 SyntaxError，同时保留中止语义）
  let rawText: string;
  try {
    rawText = await response.text();
  } catch (cause) {
    if (signal.aborted) {
      throw getAbortReason(signal, cause);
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
  if (signal?.aborted) throw signal.reason;
  // 竞速停等（与 FE-API-002 一致）：传输层忽略取消信号时调用方仍按时停止等待
  let stop!: (reason: unknown) => void;
  const stopped = new Promise<never>((_resolve, reject) => {
    stop = (reason) => {
      reject(reason);
      controller.abort(reason);
    };
  });
  const cancel = () => stop(signal?.reason);
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => stop(new DOMException('详情加载超时', 'TimeoutError')), 8_000);
  try {
    const payload = await Promise.race([
      fetchJsonChecked(
        fetchImpl,
        url,
        { signal: controller.signal, cache: 'no-store' },
        expectedRuleId
      ),
      stopped
    ]);
    return parseRuleDetailDocument(payload, expectedRuleId);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

// 可移植的最小解析器形态：不依赖本仓 Schema 文件，unknown 进、校验后出
export function parseMinimalDetail(
  payload: unknown,
  expectedId: string
): { readonly id: string; readonly title: string } {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error('详情响应不是对象');
  }
  const record = payload as Record<string, unknown>;
  if (record.id !== expectedId || typeof record.title !== 'string' || !record.title.trim()) {
    throw new Error('详情响应字段无效或编号不匹配');
  }
  return { id: expectedId, title: record.title };
}
```

#### 反例

```ts
export async function fetchRuleDetailUnsafe(url: string): Promise<RuleDetailDocument> {
  // 违规一：未分出 Request 构造阶段，且忽略 AbortSignal 自定义 reason
  const response = await fetch(url);
  // 违规二：跳过 HTTP 状态、空体边界和 Content-Type 检查，连标为 text/html 的 JSON 也会接收
  // 违规三：未分离读流错误与 JSON 语法错误，且仅靠 TypeScript as 断言跳过完整 Schema 约束与 ID 匹配校验
  const data = (await response.json()) as RuleDetailDocument;
  return data;
}
```

#### 例外与检查边界

- 约定返回 `204 No Content`（如删除成功）或 `205 Reset Content` 的接口，应由契约显式放行对应状态码并跳过 JSON 体解析。若应用自行处理条件读取并直接收到 `304 Not Modified`，只能在存在匹配的可复用表示时结合缓存恢复数据。缺少缓存时应重新获取或报告异常，不得把 `304` 当成新的 JSON 或空列表。
- 经构建工具静态打包内联进代码且已有构建期 Schema 校验的本地常量，不属于运行期外部网络响应；但通过同源 HTTP 请求按需读取的静态 JSON（如本仓 `index.json` 与 `rules/<id>.json`）仍属于外部响应，必须遵守本条。

- **静态类型检查（`type`）**：`tsconfig.app.json`（`strict: true`）配合 `examples/rule-explorer/src/contracts.ts` 与 `loader.ts`，在编译期防止未收窄的 `unknown` 响应载荷直接流入业务状态与视图层。
- **单元测试与文档正例编译执行（`unit`）**：
  - `tests/unit/contracts.test.ts` 直接调用生产详情解析器 `parseRuleDetailDocument`（覆盖 **11 个详情字段位置**）与生产索引解析器 `parseRuleIndexDocument`（覆盖 **5 个索引字段位置**），合计覆盖全部 **16 个**长度阈值字段位置的 Ajv 8.20.0 `minLength` Unicode 码点边界、非空白业务约束与业务不变量；同时从生成的 `generated/explorer/rules/FE-API-001.json` 提取并编译执行本条正例（索引走 `fetchJsonChecked`，详情走 `fetchRuleDetailChecked`），验证其阶段错误分类与上述 **11 个详情字段位置** 与生产实现一致（本条详情正例不直接覆盖 5 个索引字段位置）。
  - `tests/unit/handbook-validation.test.ts` 验证 `scripts/lib/rule-validator.mjs` 与 `scripts/lib/generator-core.mjs` 在源文档校验和生成阶段同步拒绝非空白业务长度违规（含纯空白 `verification.checkers[].ruleKey` 等字段），并与运行时解析器保持双向一致。
- **真实浏览器测试（`browser`）**：
  - **正常真实生成文件加载**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Playwright Chromium（无网络 Mock，默认 `Desktop Chrome` `1280×720` 视口及 `1280px`/`320px` 响应式重排用例）中通过同源 HTTP 加载项目实际生成的 `index.json` 与全部正式规则 `rules/*.json`；
  - **媒体类型与缓存**：`tests/e2e/rule-explorer.async.spec.ts` 让本地 HTTP 服务返回可缓存的相同合法字节，分别检查索引和详情拒绝 `text/html` 或缺头响应，重试确实再次请求并接受 `application/json; charset=utf-8`。单测还执行本条反例，确认它会误收这两种响应。
  - **双视口受控异常注入与重试恢复（`320px` 与 `1280px`）**：`tests/e2e/rule-explorer.async.spec.ts` 在 `320px` 与 `1280px` 双视口分别向索引与 `FE-API-001` 详情注入补充平面非法长度标题（`"𠮷规则"`、`"😀😀"`），验证拒绝展示且不保留为有效状态，并在真实重试收到合法响应后恢复显示；
  - **默认视口受控异常注入与重试恢复（`Desktop Chrome` `1280×720`）**：同文件在默认视口验证初始索引 HTTP 500、重复 ID 索引、普通短标题（`"X"`）索引与 `FE-API-001` 详情、以及 `FE-API-001` 详情 HTTP 500 的拒绝展示、上下文保留与点击/键盘重试恢复；
  - **默认视口受控异常注入——仅验证错误归类与拒绝（`Desktop Chrome` `1280×720`）**：同文件在默认视口验证含未声明额外字段的 `FE-JS-001` 详情（`additionalProperties: false`）、非法 JSON、HTTP 204、HTTP 200 响应体流读取中断与目标 ID 错配响应的错误分类与拒绝展示（上述 5 项用例聚焦错误归类与拒绝，未逐项扩展双视口或重试恢复断言）。
- **人工评审边界（`manual`）**：静态类型检查与现有单元/浏览器测试无法自动识别外部业务接口是否遗漏特定状态码或跨字段领域语义，仍需结合接口契约文档评审。

#### 依据与边界

- STANDARD · WHATWG Fetch Standard（2026-12-27）。WHATWG Fetch Standard（2.2.3 Statuses、5.3 Body mixin、5.4 Request class、5.5 Response class、5.6 Fetch methods / #dom-global-fetch / #abort-fetch）规定：fetch(input, init) 先调用 Request 构造器解析 URL、方法、请求头与 body（失败则拒绝），再检查 signal.aborted 并以 signal.reason 拒绝；构造成功后发包阶段的断网、DNS、TLS、CORS 或 CSP 阻断均以不透明 TypeError 拒绝；收到 4xx/5xx 时正常 resolve 且 response.ok 仅判定 200-299；204/205/304 属于 null body status；读取/解析 body 可能因流错误或 body 不可用抛出 TypeError、因中止以 reason 拒绝或因非法 JSON 抛出 SyntaxError。 Fetch 标准并不定义统一的业务错误分类枚举（将各阶段归类为 request-error/network/http/body-read/invalid-json/invalid-contract 是凌霄版工程约定，不是 WHATWG 强制要求）；Fetch 标准也不在 JS 层细分 DNS/TLS/CORS/断网等传输故障，因此禁止用浏览器或 Node 英文错误消息正则伪造细分契约；具体状态码与空响应体规则须由接口契约界定。
- STANDARD · WHATWG DOM Living Standard — AbortSignal（2026-12-27）。WHATWG DOM Living Standard（AbortSignal #dom-abortsignal-aborted / #dom-abortsignal-reason / #dom-abortsignal-abort）规定：AbortSignal.abort(reason) 允许传入任意自定义 reason（如普通 Error 或字符串），仅在未提供 reason 时默认构造 AbortError DOMException。 数据访问层接收外部 AbortSignal 时必须基于 signal.aborted 识别取消并保留原始 signal.reason，不得因 reason.name !== "AbortError" 而将其误归类为网络失败或请求构造错误。
- OFFICIAL · TypeScript Handbook — Everyday Types (any / Type Assertions)（2026-12-27）。TypeScript 官方手册 Everyday Types 明确指出：类型断言（as）在编译期会被完全擦除，不会生成任何运行期检查。 TypeScript strict 编译检查仅保障程序内部类型一致，无法约束外部网络或静态文件实际返回的字节内容。
- OFFICIAL · TypeScript Handbook — Narrowing（2026-12-27）。TypeScript 官方手册 Narrowing 说明应通过运行期类型守卫（typeof、in、类型谓词与显式检查函数）将外部 unknown 载荷安全收窄为强类型领域对象。 该来源仅界定 TypeScript 编译期类型收窄与运行期类型守卫模式本身；JSON Schema minLength 长度语义由 JSON Schema Draft-07 与 Ajv 来源界定，纯空白拒绝、trim() 有效长度与生成前一致性等额外要求归属凌霄版 LX 工程约束。
- STANDARD · JSON Schema Validation (Draft-07) — draft-handrews-json-schema-validation-01（2026-12-27）。JSON Schema Validation Draft-07（draft-handrews-json-schema-validation-01，§6.3.2 minLength、§6.1.2 enum、§6.3.3 pattern、§6.5.3 required、§6.5.6 additionalProperties）规定：minLength 的字符串长度按 RFC 7159 定义的 Unicode 字符（码点）数量计算，而非 UTF-16 码元数量（JS String.length）。 JSON Schema Draft-07 仅规定结构契约与原始字符串 Unicode 码点长度下限，并不要求拒绝纯空白字符串或校验 trim() 后的有效长度；超出 Schema 的非空白业务约束与业务不变量属于凌霄版 LX 工程要求，不可包装为 JSON Schema 强制规定。
- TOOL · Ajv JSON Schema Documentation — maxLength / minLength（2026-12-27）。Ajv 官方 JSON Schema 文档（#maxlength-minlength）明确说明：minLength/maxLength 将 Unicode 代理对计为单个字符，并将由多个码点组成的字素簇（grapheme clusters）按码点数计为多个字符。 用于明确字素簇不合并与代理对按码点计数的工具行为口径；仅对应 Schema 长度关键词校验，不涵盖业务层非空白校验或数据不变量。
- TOOL · Ajv v8.20.0 Runtime Source — lib/runtime/ucs2length.ts（2026-12-27）。经核对 Ajv v8.20.0 源码（lib/runtime/ucs2length.ts 与 lib/vocabularies/validation/limitLength.ts）及本仓锁定安装的 node_modules/ajv@8.20.0：默认选项下 minLength 调用 ucs2length，将合法 UTF-16 高/低代理对（0xD800–0xDBFF + 0xDC00–0xDFFF）计为 1、BMP 字符与孤立代理码元各计为 1，不执行 Unicode 归一化或字素簇折叠。 本仓运行期解析器与源校验器据此与锁定的 Ajv 8.20.0 保持精确一致；该源码行为属于特定校验器版本实现细节，不替代业务非空白约束或跨版本假设。
- STANDARD · IETF RFC 9110 — HTTP Semantics（2026-12-30）。RFC 9110 §8.3 说明 Content-Type 指明表示的媒体类型，缺少时接收方可视为二进制或检查数据。§15.4.5 的 304 表示条件请求可复用已有表示，§15.3.3 的 202 表示接受处理而非处理完成。 HTTP 并未要求所有端点拒绝缺少 Content-Type 的响应。状态码也无法替代端点的业务回执。
- STANDARD · IETF RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format（2026-12-27）。RFC 8259 §8.1 和 §11 规定开放系统间交换的 JSON 采用 UTF-8，注册媒体类型为 application/json，未定义 charset 参数。 本样板接受常见的 UTF-8 参数写法，不要求服务器附带该参数。其他 JSON 媒体类型能否使用由具体端点约定。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版在 WHATWG Fetch、TypeScript Narrowing 与 JSON Schema 之上附加三类自主工程业务约束：（1）按可观察阶段区分错误，并在读取前拒绝缺失或不符合索引、详情契约的媒体类型；（2）拒绝纯空白字符串（含 ASCII 空白与全角空格 U+3000 等）、要求带阈值字段在 trim() 后仍至少包含阈值个 Unicode 码点且不静默归一化或篡改原始文本，并在源文档校验（scripts/lib/rule-validator.mjs）、生成器（scripts/lib/generator-core.mjs）与运行时（examples/rule-explorer/src/contracts.ts）三端同步执行；（3）索引 ID 唯一性、compactId/detailPath 对齐、levelCounts 分布对齐及详情返回 ID 与请求目标一致。 上述额外业务约束与生成前一致性治理属于凌霄版自主工程要求，并非 WHATWG Fetch、JSON Schema 或 TypeScript 的普遍强制规定；任何源数据在生成阶段即须满足全部业务约束，禁止生成运行时无法加载的派生文件。

#### 人工评审要点

- 确认 fetch 封装通过显式 new Request(url, init) 阶段而非浏览器/Node 英文错误消息正则区分请求构造错误与传输拒绝
- 确认传入自定义 AbortSignal.abort(reason) 时原样保留 reason，不会误报为网络中断或非法请求
- 确认运行时解析器按 Unicode 码点（与 Ajv 8.20.0 minLength 一致，不用 String.length UTF-16 码元计数）拒绝正式 JSON Schema 判为无效的数据（含 minLength、additionalProperties: false 与嵌套字段），且未用 response.json() as DomainType 绕过校验
- 确认源文档校验与生成器同步执行“trim 后至少 N 个非空白 Unicode 码点”等额外业务约束，不会产出客户端拒绝加载的派生 JSON
- 核对状态通过后、读取前是否校验 Content-Type。用合法字节配错类型或缺头，确认拒绝展示，修复后能绕过错误缓存重试。
- 确认接口契约允许无响应体（如 204/205）时不会无条件解析 JSON，而要求 JSON 的接口显式拒绝 204/205/304

---

<a id="fe-api-002"></a>

### FE-API-002【强制】非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试

- **English**: Guard non-idempotent write operations against duplicate submission, enforce explicit timeouts, and forbid blind retries
- **Summary**: Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：ssr / client-runtime / test；语言：typescript / javascript（ES2022+ / TypeScript 6.0）；场景：创建订单、扣款支付、提交审批、发券等非幂等写接口；慢网响应头/响应体超时中断、调用方主动取消与可重试读请求/真幂等写请求分级策略
- **验证与门禁**：静态检查 + 单元测试 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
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
   - **取消等待不撤销业务写入**。调用前信号已中止则不发请求。`JSON.stringify` 可能调用载荷的 `toJSON()`，序列化期间也可能同步触发取消，因此必须在序列化后、调用传输层前再次检查 `signal.aborted`。调用传输层后停止等待，服务端可能已写入，必须保留原始 `reason` 并提示结果未确认。若序列化结果为 `undefined`，按请求构造失败处理，释放提交锁且不发送请求。

**区分按钮解锁和业务可重发。** 订单超时后允许回到可操作界面，但结果不明时先提供按业务流水查询的入口。若查询仍在处理，保留原意图与核对入口。只有服务端明确支持同一意图幂等重放时才按契约复用原键和原载荷。用户改了商品或数量后要重新确认。

#### 原因与典型错误后果

- **把 `503` 或断连误报为“确定未提交”导致双重下单**：反代或网关在应用节点落库扣款后发生上游断开，浏览器收到 `503` 或网络错误；若前端将其归类为 `rejected` 并提示“提交失败，请重试”，用户再次点击将直接产生两笔订单或双重扣款；
- **仅在 `fetch()` 阶段计时导致响应体慢读永久卡死**：服务端快速吐出 HTTP 200 响应头后响应体流卡住，若 `clearTimeout` 在 `await fetch()` 结束时就执行，应用将永远卡在 `await response.text()` 与忙碌态，迫使用户刷新重提；
- **仅凭携带幂等键请求头就放行重试**：若后端接口并未真正持久化并比对 `Idempotency-Key`，前端盲目把“带了头”当作“已幂等”，重发请求同样会造成重复写入。

#### 正例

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

#### 依据与边界

- STANDARD · WHATWG Fetch Standard（2026-12-27）。WHATWG Fetch Standard（5.6 Fetch methods）未为 fetch() 规定默认的应用层超时时间，且同一 AbortSignal 贯穿请求发送与响应体读取阶段；若在 fetch() 返回响应头后立即清除超时定时器，响应体流挂起时将失去超时保护。 Fetch 标准仅提供基于 AbortSignal 的中止通道，不定义业务层防重复提交锁、接口成功状态码契约或后端幂等保障语义。
- STANDARD · WHATWG DOM Living Standard — AbortSignal（2026-12-27）。WHATWG DOM Living Standard（AbortSignal）定义了 signal.aborted、signal.reason 与 AbortController.abort(reason)，支持在组合外部取消信号与内部超时信号时原样保留调用方取消原因，与超时中止及传输中断明确分离。 组合外部 signal 与内部超时定时器时须在响应体读取完成后于 finally 释放定时器与事件监听器，避免监听器泄漏。
- STANDARD · Ecma International — ECMA-262 17th edition (try statement and JSON serialization)（2026-12-30）。ECMA-262 §25.5.4.2 规定 JSON 序列化会调用对象可调用的 toJSON 方法；该同步方法可以触发外部 AbortSignal 中止。 该标准定义序列化行为，不规定业务提交结果分类；序列化后、调用传输层前再次检查 signal 属于凌霄版安全约束。
- STANDARD · IETF RFC 9110 — HTTP Semantics（2026-12-30）。RFC 9110 §9.2.2 限制非幂等请求的自动重试，§15.3.2 的 201 表示已创建资源，§15.5.21 的 422 表示无法处理内容中的指令。 状态码本身不能证明订单库是否写入。以下库存拒绝回执及无副作用保证是示例接口约定，冲突或无法确认时先核实是凌霄版要求。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版按线上资损与重复下单事故的教训，定下四项强制工程要求：（1）写操作提交须在首个 await 前设置同步逻辑层在途锁及界面忙碌反馈；（2）常规请求须设置覆盖响应头与响应体读取的显式超时边界；（3）严格区分“确定业务拒绝”与“结果未确认（5xx/断连/超时/非契约空响应）”；（4）严禁仅因前端携带了幂等键请求头就假定服务端已实现真幂等，无服务端幂等契约保证时严禁盲重试。 前端防重入锁与幂等键传参是前端侧必要防线，不能替代后端服务端真正的幂等存储校验、数据库唯一约束或分布式锁。

#### 人工评审要点

- 核查所有非幂等写操作是否在首个 await 之前设置同步逻辑层在途锁（inFlight），且在 finally 中可靠释放，不只依赖延迟生效的按钮 disabled 样式
- 核查网络请求封装是否明确界定了响应头超时与整次请求/响应体读取超时范围，并在响应体读取结束的 finally 中释放定时器与外部 AbortSignal 监听器
- 核查无服务端幂等契约保障的 POST 遇到 503、其他 5xx、连接断开、超时或不符合接口契约的 204/畸形 2xx 时，是否归类为“结果未确认”并引导先核查状态，绝不误报为“确定已拒绝”或诱导盲重试
- 核查使用 Idempotency-Key 时是否以明确服务端幂等契约（而非仅凭存在请求头）作为重试前提，且同一意图复用同键、修改内容/新意图更换新键，重试不顺延首次登记的过期时间、过期后同键不得再发

---

<a id="fe-api-003"></a>

### FE-API-003【强制】让筛选、排序与翻页共用同一查询条件

- **English**: Keep filters, ordering and continuation tokens in the same query
- **Summary**: Carry a cursor only within its query. Reset pagination when the query changes and use the API’s end signal even for short or empty pages.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：typescript / javascript；场景：按时间筛选的订单列表和支持游标续查的搜索结果
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ASYNC-001`、`FE-UX-005`、`FE-API-001`

#### 正文规定

把筛选、排序字段及方向、可见数据范围和分页位置组成一次查询。改变条件或清空筛选时，先将页号归到约定起点或取消游标，再发新请求。旧数据、总数和选择范围按新条件一起核对，迟到响应按 `FE-ASYNC-001` 处理。

- 页号接口要约定从 0 还是 1 开始。若删除使末页越界，按新总数请求合法页，避免无限回退。总数缺失或只是估计值时，不显示虚构的精确页数。
- 游标接口按原值传回服务端发出的令牌，禁止拆解拼装。按契约判断末页。令牌过期时保留条件，提示从头刷新，不能把新首页接在旧结果之后。同一查询内连续出现重复令牌应停止自动加载并报告异常；已见令牌集合属于这一次查询，换条件就换新集合，不得用模块级全局集合跨查询判重——新查询合法返回相同令牌字符串会被误报，续查失败后用同一令牌重试也会被自己拦下。
- 数据可变时与服务端约定稳定的次序，例如 `createdAt DESC, id DESC`。要求全量不重不漏的导出另约快照边界，唯一排序本身无法冻结期间的增删。

#### 原因与典型错误后果

按时间排序时，多笔订单可能落在同一秒。换筛选后沿用上一组的续查位置，会跳过新结果的前几页。页面看似有数据，用户却无法找到刚创建的订单。

#### 正例

此接口约定缺少 `next` 或其值为 `null` 时结束，否则为非空令牌。输入已按 `FE-API-001` 解析。明确传递允许的查询字段可以避免把旧位置混回去。已见令牌集合随查询条件创建：条件一变就新建分页器、丢弃旧集合；令牌在续查请求成功后才登记，请求失败时可用同一令牌重试；调用方漏调确认、直接拿下一页续查时，分页器把上一枚令牌补登记，不让它逃出判重。

```ts
// 筛选、排序、页大小与可见范围共同组成一次查询；本例无可见范围维度时须注明，
// 有则一并入 Filter。改页大小能否沿用游标按契约决定（见例外），默认视为新查询。
type Filter = {
  state: 'open' | 'paid';
  order: 'newest' | 'oldest';
  pageSize: number;
};
function firstPage({ state, order, pageSize }: Filter) {
  return { state, order, pageSize };
}
// 已见令牌集合属于一次查询：换筛选/排序/页大小就新建分页器，旧集合随之丢弃，
// 绝不能放模块级全局跨查询共享。令牌在续查请求成功后才登记（confirmPage），
// 请求失败时用同一令牌重试不会被自己拦下。
function createPager(query: Filter) {
  if (!Number.isInteger(query.pageSize) || query.pageSize <= 0) {
    throw new RangeError('pageSize 须为正整数');
  }
  const seenCursors = new Set<string>();
  let pendingCursor: string | null = null;
  return {
    first: () => firstPage(query),
    continuePage(page: { next?: string | null }) {
      if (page.next == null) {
        // 已到末页：上一枚待确认令牌的续查显然已成功，登记后收尾
        if (pendingCursor !== null) {
          seenCursors.add(pendingCursor);
          pendingCursor = null;
        }
        return null;
      }
      // 空串/空白令牌不是有效游标，按契约异常处理，不得原样传回
      if (page.next.trim().length === 0) {
        throw new Error('分页令牌为空，响应不符合契约');
      }
      // 同一查询内重复令牌停载并报告异常，防止自动加载死循环
      if (seenCursors.has(page.next)) {
        throw new Error('分页令牌重复，已停止自动加载');
      }
      if (pendingCursor !== null && pendingCursor !== page.next) {
        // 调用方没调 confirmPage 就拿下一页来续查，说明上一枚令牌的请求已成功
        // 并产出了这一页，先把它登记为已用，别让它日后重复出现时查不出来
        seenCursors.add(pendingCursor);
      }
      // 与待确认令牌相同：续查失败后的重试，原样重发同一请求，不算重复
      pendingCursor = page.next;
      return { ...firstPage(query), cursor: page.next };
    },
    // 续查请求成功拿到响应后调用：此时才把令牌登记为已用
    confirmPage() {
      if (pendingCursor !== null) {
        seenCursors.add(pendingCursor);
        pendingCursor = null;
      }
    }
  };
}
```

#### 反例

```js
// 换了订单状态却复用上一页的游标，且错误地将不足 20 行当成末页。
const changed = { ...previousRequest, state: 'paid' };
const atEnd = response.rows.length < 20;
```

#### 例外与检查边界

本地完整小集合可在内存中排序分页。服务端若按 AIP-158 支持续查时改变页大小，可保留令牌。不能据此推断另一个接口也支持。

给第一页返回空数组和有效令牌，下一页返回两条时间相同的记录。核对续查请求带原令牌且两条记录均可达。切换筛选后再放回旧请求，核对新请求不带旧令牌、列表和计数不回退。此项需要有对应契约的服务联调。

#### 依据与边界

- INDUSTRY · Google API Improvement Proposals — Pagination（2026-12-27）。Google AIP-158 约定页令牌不透明，允许短页或空页后继续返回令牌，除页大小外续查参数须一致。 这是一种接口约定。末页标记、页大小变化和过期策略以业务接口为准。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。将查询条件、可见范围与翻页位置一起维护，重置无效位置，避免跨条件混页。 唯一排序键及快照稳定性需要服务端协作，前端去重无法补回遗漏项。

#### 人工评审要点

- 切换条件后的第一个请求是否仍携带旧游标？
- 空页有下一页标记时，用户能否继续？

---

<a id="fe-api-004"></a>

### FE-API-004【强制】往返保留标识、金额、枚举和空值的业务含义

- **English**: Preserve IDs, money, enum values and field presence on the wire
- **Summary**: Agree on units, precision and omitted versus null fields. Keep identifiers lossless and handle unknown enum values before offering actions.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：typescript / javascript；场景：含长整型主键、金额字段或部分更新语义的详情与编辑接口
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-API-001`、`FE-GEN-001`、`FE-TS-002`

#### 正文规定

在请求适配层列清每个字段的传输名称、类型、单位、精度、可空性和读写方向。对照真实服务样本走通“读取 → 修改一项 → 提交 → 回读”，不能只对照 TypeScript 接口。

- 标识按契约保持原值，包括前导零和大小写。超出安全整数范围的 ID 与服务端约定用文本等无损表示，禁止把已经舍入的数字转成字符串补救。
- 金额明确币种和小数位，分开显示格式与提交值。使用最小单位整数时，先确认范围安全。日期要区分日历日、带偏移的时刻与业务时区。
- 部分更新要约定缺字段、`null`、空串、`0` 和 `false` 的差别（缺字段与 `null` 的语义以接口契约本身为准；PATCH 背景可参考 RFC 5789 与 JSON Merge Patch RFC 7396，但不替代契约约定）。枚举新增值可以显示“状态待识别”，但依赖该状态的审批动作须等语义确认后再开放。

#### 原因与典型错误后果

两个相邻订单号转成同一数字，可能把甲的退款提交给乙。把未修改字段补成空串，会在只改备注时一并删除联系人。

#### 正例

本接口把不传备注解释为保持原值，`null` 表示清除，空串可保存。记录标识由接口直接给出文本。

```ts
type NoteEdit = { kind: 'keep' } | { kind: 'clear' } | { kind: 'replace'; text: string };
function toPatch(id: string, note: NoteEdit) {
  if (note.kind === 'keep') return { id };
  return { id, note: note.kind === 'clear' ? null : note.text };
}

// 金额用最小单位整数提交（分），显示格式与提交值分开；零是有效值，不得用 || 回退
function toAmountPatch(id: string, amountCents: number) {
  if (!Number.isSafeInteger(amountCents)) throw new Error('金额超出安全整数范围');
  return { id, amountCents };
}

// 未知枚举只显示待识别，不开放依赖该状态的动作
const KNOWN_STATES = new Set(['open', 'paid', 'closed']);
function canApprove(state: string): boolean {
  return KNOWN_STATES.has(state) && state === 'open';
}
```

#### 反例

```js
const id = String(JSON.parse('{"id":9007199254740993}').id);
// 二进制双精度解析后得到 "9007199254740992"。
const patch = { id, note: draft.note || '', amount: draft.amount || previous.amount };
const canApprove = state !== 'closed'; // 未识别的新状态也被放行
```

#### 例外与检查边界

有完整范围保证的整数无需一律改成字符串。采用专用编解码时也要让接口文档、客户端、网关、测试夹具和日志脱敏策略一致。

使用 `"0007"` 和 `"9007199254740993"` 两个标识。将金额改为零，分别保持和清空备注，再注入未知状态。比对请求原文与回读值，确认未知状态未开放审批。通用 Schema 不能推断这些业务意图。

#### 依据与边界

- STANDARD · IETF RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format（2026-12-27）。RFC 8259 §6 提醒以二进制双精度交换数字时存在范围和精度限制，§4 讨论对象成员名唯一性。 JSON 不指定金额单位、主键类型或缺字段的更新行为。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。按传输契约逐项验证、无损保留与回传，禁止把无法识别的枚举静默映射为可操作状态。 金额可用约定的十进制文本或安全范围内的最小货币单位整数。

#### 人工评审要点

- 是否在 JSON 解析之前就约定长 ID 的无损编码？
- 未修改、主动清空、合法零值和未知枚举能否分别识别？

---

<a id="fe-api-005"></a>

### FE-API-005【强制】区分认证失效与权限拒绝，阻止跨身份重放

- **English**: Distinguish authentication failures from denied access
- **Summary**: Refresh credentials only under an explicit contract. Bound replays, ignore responses from earlier sessions and never resend a write as a different user.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：typescript / javascript；场景：会话到期、并发刷新、账号或租户切换时的请求恢复
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-API-002`、`FE-ASYNC-001`、`FE-SEC-004`、`FE-UX-001`

#### 正文规定

遇到 `401`，先按认证挑战与业务契约决定能否续期。允许续期时，同一会话的并发失败共享一次进行中的刷新，给刷新设置截止时间，刷新接口本身不得进入同一重试流程。失败时结束所有等待，集中引导登录。续期成功只对仍属原会话、契约允许且尚未重放的请求进行有界恢复。

`403` 表示服务端理解但拒绝履行。给出可行的返回路径或经确认的申请入口，禁止用相同凭据不停重试。例外：契约明确标识为 CSRF 令牌过期、step-up 重新认证等情形时，按契约走重新认证/刷新令牌流程，而不是当作最终拒绝；无明确标识时不得自行猜测。切换账号、角色范围或租户时立即撤销旧会话的显示和重放资格，刷新结果本身也要重新核对会话。敏感页面按安全策略撤下已无权展示的内容。

不得把网络断开、跨域阻断或隐藏资源存在性的 `404` 一律当作登录失效。写操作转 `FE-API-002` 核对结果，不能在换号后代替前一用户重发。

#### 原因与典型错误后果

多次并发刷新会让单次有效的续期凭据相互冲突。最危险的情形是旧标签页排队保存，登录切换后队列用另一人的凭据继续写入。

#### 正例

下例只做恢复分流。每次登录或切换授权范围都会创建新的会话对象。调用方在共享刷新完成和最终提交结果前再核对一次对象身份。

```ts
// canRenew 必须由 WWW-Authenticate 挑战与业务契约共同判定，不得只凭状态码猜测
// reauthRequired 只认契约明确标识（CSRF 令牌过期、step-up 重新认证），无标识不得猜测
// operation 区分读/写：写操作默认不自动重放，续期后按 FE-API-002 核对结果再决定
// replayed 约束所有恢复路径：已重放/已重新认证过再失败，不再续期，直接引导登录
function recovery(
  status: number,
  sameSession: boolean,
  canRenew: boolean,
  replayed: boolean,
  operation: 'read' | 'write',
  reauthRequired: boolean
) {
  if (!sameSession) return 'discard';
  if (status === 403) return reauthRequired && !replayed ? 'reauthenticate' : 'denied';
  if (status !== 401) return 'other';
  if (operation === 'write') return canRenew && !replayed ? 'renew-then-reconcile' : 'sign-in';
  return canRenew && !replayed ? 'join-refresh' : 'sign-in';
}
```

#### 反例

```js
if (response.status === 401 || response.status === 403) {
  await refresh(); // 刷新失败也走这一拦截器
  return send(original); // 未核对写入意图、账号或重放次数
}
```

#### 例外与检查边界

统一登录跳转或不可续期会话可直接进入重新认证。在 HTTP 之外用业务错误码表达过期的旧接口，由适配层按明确文档映射，保留原状态供排查。

让两个读请求同时返回过期挑战，验证只产生一次刷新。依次让刷新失败、返回后再收 `401`、刷新中切换身份。核对无无限等待、退出后无旧数据、无跨用户写入。对照无重新认证标识的 `403` 时刷新次数为零，有契约标识时只走一次重新认证、失败不再循环。需在项目身份环境核验。

#### 依据与边界

- STANDARD · IETF RFC 9110 — HTTP Semantics（2026-12-30）。RFC 9110 §15.5.2 至 §15.5.5 区分缺少有效认证、拒绝履行和资源未找到，403 可与凭据无关。 状态码不能单独推导令牌是否可刷新，也不能证明用户可申请某项权限。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。刷新任务、重放队列和可见数据按会话隔离，退出或切换主体即使旧代失效。 是否启用续期由身份系统决定，前端不得自行发明刷新协议。

#### 人工评审要点

- 刷新失败后排队请求是否全部结束等待？
- 旧身份的响应能否覆盖新身份或将旧写入带给新用户？

---

<a id="fe-api-006"></a>

### FE-API-006【强制】批量写入逐项核对，单独恢复失败项

- **English**: Reconcile batch writes against the submitted IDs
- **Summary**: Match each item to the original submission. Separate confirmed success, explicit rejection, pending work and unknown outcomes before offering recovery.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：javascript / typescript；场景：审批、批量导入与逐项返回处理结果的任务
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-UX-005`、`FE-API-002`、`FE-API-001`

#### 正文规定

发送前冻结业务 ID、操作类型、版本和本次请求标识。一个实体可在同一批次出现多次时，为每项分配独立操作标识。响应按原标识配对，禁止依赖数组顺序、当前页或仍勾选的记录推断结果。

1. 明确成功的项更新为权威状态并退出待操作集合。明确未执行的项展示原因，修正后再按权限重试。
2. 受理中的项保留任务号及查询入口。结果缺失、同项回执冲突、传输中断都要保留核对入口，不得归入可盲重试的失败项。发现无关标识时拒绝用它更新当前数据并报告契约异常。
3. 汇总数必须能对上原提交数。返回列表或刷新后仍应能依任务标识查到结果，不能只弹一个瞬时的“处理成功”。

#### 原因与典型错误后果

审批十项，八项完成、一项拒绝、一项仍在队列中。若页面仅判断 HTTP 成功，用户会漏掉待办。若给出“重试全部”，又可能重复执行已完成的八项。

#### 正例

下例只处理已校验类型、状态枚举和任务归属的回执（`status` 枚举校验在调用前完成，函数内不再重复校验，接入时须保证该前置成立）。`operationIds` 为本次不重复的操作标识（同一实体多次出现时每项独立标识，禁止传实体 ID 导致 Map 塌缩）。重复回执一律转人工或服务端核对；无关标识标记契约异常并保留其余对账结果，不整批丢弃。

```js
function reconcile(operationIds, receipts) {
  const result = new Map(operationIds.map((id) => [id, 'unknown']));
  const seen = new Set();
  const contractAnomalies = [];
  for (const { id, status } of receipts) {
    if (!result.has(id)) {
      // 无关标识：标记契约异常并保留其余对账结果，已确认成功项仍可呈现
      contractAnomalies.push(id);
      continue;
    }
    result.set(id, seen.has(id) ? 'unknown' : status);
    seen.add(id);
  }
  // 汇总对账：各项计数之和必须等于原提交数
  const counts = {};
  for (const status of result.values()) counts[status] = (counts[status] ?? 0) + 1;
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (total !== operationIds.length) throw new Error('对账汇总与提交数不一致');
  return { result, counts, contractAnomalies };
}
```

#### 反例

```js
// 回执顺序与列表不同，缺少的回执又被当作失败，可能导致重复审批。
const retry = visibleRows.filter((row, i) => !results[i]?.success);
await approveAgain(retry);
```

#### 例外与检查边界

真正全有或全无的事务可按整批确认。若仅返回任务号或成功总数，不能猜测某一行是否成功，应获取明细或刷新有权威状态的记录后再允许后续操作。

提交甲、乙、丙，依次返回丙成功、甲明确拒绝并漏掉乙。应仅允许修正甲，乙待核实，丙不再发送。再让两份甲回执冲突，检查甲也转入核实。联调时对照最终记录与实际副作用次数。

#### 依据与边界

- STANDARD · IETF RFC 9110 — HTTP Semantics（2026-12-30）。RFC 9110 §15.3.3 的 202 表示已接受处理，处理可能尚未完成。 批量项的分组、状态、事务性与查询入口由接口定义。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。提交时保存操作与实体的对应关系，按原提交清单对账。 只对允许部分成功的接口逐项结算，原子接口按整体回执判断。

#### 人工评审要点

- 重复、无关、缺少的条目能否引发对账提示？
- 恢复请求是否错误地包含成功或结果未确认项？

---

<a id="fe-api-007"></a>

### FE-API-007【强制】上传按文件跟踪，区分传输、处理与可用

- **English**: Track uploads through transfer, processing and availability
- **Summary**: Give each upload an identity independent of its filename. Wait for server acceptance, handle cancellation and verify that the final object can actually be used.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：html / javascript / typescript；场景：多附件编辑、同名重传、分片合并和异步扫描
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-API-006`、`FE-API-002`、`FE-SEC-005`、`FE-ASYNC-001`

#### 正文规定

为每个待传文件分配本地项标识和当前尝试标识。展示排队、传输、服务端处理和可用状态。传输进度实现手段须写明：`fetch` 上传进度支持有限，需要真实进度时用 `XMLHttpRequest` 的 upload progress 或流式请求体（并探测支持）；不支持时降级为不确定进度指示，不得伪造百分比。失败分清可修正、可续传与需核实。禁止用文件名作为唯一键，也不能把读完本地文件或发送进度到达 100% 当成已可用。

- 对浏览器原生 `FormData` 直交 `fetch` 的请求，让浏览器生成包含边界的 `Content-Type`。复用 JSON 请求封装时检查它没有强制写入默认 JSON 请求头。
- 仅凭 `202` 或已收齐分片不能确认入库。保存任务号，按截止时间、退避和取消约定查询，直到取得匹配的文件标识与可用状态。提交业务表单时重新核对附件归属。
- 移除或重传只使对应尝试失效。中止本地等待后核实远端是否仍在处理，按协议取消任务或回收未关联文件。文件内容和授权检查见 `FE-SEC-005`。

#### 原因与典型错误后果

用户连续选择两个同名发票，第一份扫描较慢。按名称写回会覆盖第二份。用户随后删除第一份时，真实关联与页面显示可能已经相反。

#### 正例

```js
// upload 在请求层处理截止时间、状态与回执校验，返回受理中或已可用的对象。
const data = new FormData();
data.append('attachment', file, file.name);
let receipt;
try {
  receipt = await upload(data, attempt.signal);
} catch (error) {
  // 超时/断连但服务端可能已受理：结果未确认，凭任务号/尝试标识核实，不得直接判失败或盲目重传
  // 对账本身失败也不能掩盖原始错误：吞掉对账异常、保留未确认状态，等下次核实
  try {
    if (attempts.get(rowId) === attempt) {
      showUncertain(rowId, attempt.id);
      await reconcileUploadByAttempt(attempt.id);
    } else {
      // 已被新尝试取代：远端可能留有孤立对象，同样要核实回收，不能无人过问
      await reconcileDetachedAttempt(attempt.id);
    }
  } catch {
    // 对账未完成不改变未确认结论，原始错误照常抛出
  }
  throw error;
}
if (attempts.get(rowId) === attempt) {
  showReceipt(rowId, receipt);
} else {
  // 交给任务管理器核实孤立对象，不能把旧文件重新塞回表单。
  await reconcileDetachedUpload(receipt);
}
```

#### 反例

```js
const body = new FormData();
body.append('attachment', file);
await fetch('/attachments', {
  method: 'POST',
  headers: { 'Content-Type': 'multipart/form-data' }, // 缺少实际 boundary
  body
});
rows[file.name].state = 'ready'; // HTTP 失败或仍待扫描也显示成功
```

#### 例外与检查边界

预签名直传可能要求指定媒体类型和原始字节。允许提交“待扫描”附件的产品应在后续流程阻止把它当成可用文件，并提供处理失败后的替换入口。

并行上传不同内容的同名文件，中途撤销一项并重选。让旧回执最后到达，另一项由受理转为扫描失败。检查每项状态、业务保存载荷、服务端实际关联及未引用对象回收。只测文件选择框不足以确认上传成功。

#### 依据与边界

- STANDARD · WHATWG Fetch Standard（2026-12-27）。Fetch 的 BodyInit 提取算法为 FormData 生成 multipart 边界并给出对应媒体类型。 浏览器编码表单不证明服务端已保存、完成扫描或允许下载。
- STANDARD · IETF RFC 9110 — HTTP Semantics（2026-12-30）。202 表示请求已获接受，后续处理仍可能失败。 服务端回传的任务和文件状态按业务契约定义。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。文件身份、取消范围、上传代次与最终可用性分别核对。 分片大小、清理时限及断点恢复均由具体上传协议决定。

#### 人工评审要点

- 同名文件并行或取消重传时，旧响应是否串到新行？
- 业务保存是否只关联满足契约的文件标识？

---

<a id="fe-api-008"></a>

### FE-API-008【强制】交付下载前核对响应，移除入口时回收对象 URL

- **English**: Validate the file response and release temporary download URLs
- **Summary**: Reject error documents before creating a download link. Keep the URL alive while the user can use it and revoke it on replacement or disposal.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：javascript / html；场景：小型报表下载、二进制响应和浏览器内的临时 Blob 链接
- **验证与门禁**：浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-001`、`FE-SEC-005`、`FE-PERF-003`、`FE-ASYNC-001`

#### 正文规定

发布下载入口前，按接口核对状态码、响应类型、完整读体和必要的内容约束。对错误页、错误 JSON、未获授权或意外空文件，给出恢复入口。生成任务尚未完成时显示进度或任务号。拿到文件可提示“可下载”，禁止只因触发点击就显示“已保存到磁盘”。

用 `URL.createObjectURL` 暴露临时数据时，指定唯一持有者。链接仍可用或预览仍依赖该地址时保持地址有效，替换、关闭或卸载时撤下入口并撤销旧地址。不要靠猜测的延时回收。若允许多次请求，按 `FE-ASYNC-001` 拦住迟到结果。未经审核的内容不得直接作为同源活动文档预览。

#### 原因与典型错误后果

网关把过期会话重定向到登录页，最终返回 `200 text/html`。无条件下载就会把登录页保存成报表。另一种故障是刚生成链接就撤销地址，用户点击时文件已经不可读。

#### 正例

示例展示已授权的小型纯文本报表。服务端限制体积，契约为 `200 text/plain` 且字节非空。调用方在发起新查询时先 `clear()`，用请求层控制超时、重定向和取消。只将当代响应传入 `show`，失败时显示错误，卸载时调用 `clear()`。替换策略：本例 `show` 先 `clear()` 再校验，校验失败时旧入口已被撤下；若产品要求保留旧入口，须先校验新响应再替换，并在契约中写明。按契约需要核对 `Content-Disposition` 文件名与校验和时，在发布入口前一并校验。此例不提供通用预览能力。

```html
<a id="report" download="report.txt" hidden>下载报表</a>
```

```js
function bindReport(link) {
  let current = null;
  let revision = 0;
  function clear() {
    revision += 1;
    link.hidden = true;
    link.removeAttribute('href');
    if (current !== null) URL.revokeObjectURL(current);
    current = null;
  }
  async function show(response) {
    clear();
    const mine = revision;
    const type = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
    if (response.status !== 200 || type !== 'text/plain') {
      throw new Error('报表响应不符合约定');
    }
    const file = await response.blob();
    if (mine !== revision) return false;
    if (!file.size) throw new Error('报表内容为空');
    current = URL.createObjectURL(file);
    link.href = current;
    link.hidden = false;
    return true;
  }
  return { show, clear };
}
```

#### 反例

下例在相同的链接上把错误页也交给用户，链接撤下后对象 URL 仍能重新读取。

```js
function bindReport(link) {
  return {
    async show(response) {
      link.href = URL.createObjectURL(await response.blob());
      link.hidden = false;
      return true;
    },
    clear() {
      link.hidden = true;
      link.removeAttribute('href');
    }
  };
}
```

#### 例外与检查边界

大文件优先采用已授权的直链或流式交付，避免将整个对象读入浏览器内存。支持零字节文件、分段响应或校验和的端点须按各自契约判定。媒体类型只是筛选条件，不是内容安全证明。

`tests/e2e/business-examples.spec.ts` 从本条提取代码，在 Chromium 中读取实际下载字节，替换和清理后再次访问旧地址应失败。对照反例能下载登录页，清理后地址仍可读取。产品另验权限变化、流中断、预览隔离及大文件内存占用。

#### 依据与边界

- STANDARD · WHATWG Fetch Standard（2026-12-27）。Fetch 的 Response 暴露状态和响应头，读取 blob() 是单独的异步步骤。 接口允许的状态、媒体类型与文件内容由项目定义。
- STANDARD · W3C File API — Blob URLs（2026-12-27）。File API 草案规定对象 URL 的映射和撤销，撤销后新的解引用应按网络错误处理。 草案不提供文件已落盘的确认。资源由谁持有、何时替换由应用定义。
- STANDARD · WHATWG HTML — Downloading resources（2026-12-27）。HTML 的 download 属性表达下载意图，并可给出建议文件名。 浏览器仍可调整文件名或阻止下载。不能从链接点击推断用户已保存。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。仅发布核对过的文件入口，随所有者更新和退出对称回收。 预览支持的格式、体积限制和安全隔离需要额外的业务策略。

#### 人工评审要点

- 文件流、错误页与告知用户的状态是否一致？
- 预览、下载共享同一地址时，是否确认最后一个消费者已释放？

---

<a id="fe-api-009"></a>

### FE-API-009【推荐】离线写操作先入持久队列，重连后逐项对账再清队

- **English**: Queue offline writes durably and reconcile each one after reconnecting
- **Summary**: Persist queueable writes in an outbox with idempotency keys, flush on multiple triggers, and reconcile unknown outcomes instead of blindly resending.
- **适用作用域**：宿主：browser / worker；阶段：authoring / client-runtime / test；语言：javascript / typescript（ES2022+ / TypeScript 6.0）；场景：巡检、仓储、表单类应用在弱网或无网时继续录入，恢复网络后统一同步；移动端提交中途断网，用户以为已保存，实际上请求没到服务端
- **验证与门禁**：单元测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-002`、`FE-API-005`、`FE-API-006`、`FE-CMP-006`、`FE-CMP-007`

#### 正文规定

场景：巡检员在地下车库录了十条记录，信号时有时无。界面若每条都转圈报错，他会改用纸笔；若界面假装「已保存」而请求根本没发出去，数据丢了都不知道。离线队列要解决的是中间状态：先把写操作可靠地存下来，如实告诉用户还没同步，网络回来后逐项发、逐项核对。

1. **先落盘，再谈发送；入队不等于已保存。** 可入队的写操作先写进持久存储（浏览器里通常是 IndexedDB），条目至少带：客户端生成的操作标识（同时作幂等键，用 `crypto.randomUUID()` 这类强唯一方式生成）、入队时的登录主体标识、载荷、它所基于的服务端版本、创建时间、单调递增的入队序号与当前状态。`ownerId` 只用于客户端防止误发，不能充当授权依据；服务端必须依据当前认证主体独立校验身份与资源权限。序号不能省：持久存储按主键取回的顺序不等于入队顺序，没有序号就无从保证同对象按序发送。写进内存数组不算入队——页面一关就没了。界面状态要诚实：待同步、同步中、冲突、失败分别呈现，「已保存到本机、待同步」和「已提交」是两句话，不能混着说。
2. **入队资格先审，不是所有写都能排。** 前提是服务端有幂等契约（同键同载荷只生效一次，见 FE-API-002），并且能按操作标识查询这条到底生效没有，两个缺一不可：只有对账、没有幂等时，查到「未生效」与原请求迟到落库之间仍有竞态，重发照样可能重复。缺任何一个的接口，自动重发就是在赌会不会重复落库，只能保留草稿、等用户手动确认。支付、扣款这类不可逆操作不静默排队，离线时直接告诉用户现在提交不了。
3. **触发发送的时机要多路，`navigator.onLine` 只能当提示。** 应用启动、收到 `online` 事件、页面重新可见、用户手动点「立即同步」，都应尝试冲刷队列。`onLine` 为真只说明连上了某个网络，不代表你的服务端可达（连着没外网的路由器它也报在线），所以它只能用来决定「值得试一次」，发送成功与否以请求结果为准。Background Sync 可以作为增强：注册 sync 后，Chromium 系浏览器会在网络恢复时唤醒 Service Worker 发送，哪怕页面已关。但它目前只有 Chromium 系支持，Firefox 和 Safari 没有，队列机制不能只靠它；且它只给信号不存数据，队列本体仍在 IndexedDB 里。
4. **冲刷要防并发、防乱序、防无限重试。** 同一时刻只跑一个冲刷（多标签页时用 Web Locks 或等效互斥，避免两个页面同时发同一条）。同一业务对象上的操作按入队序号发，前一条未确认（失败、冲突、未决）时同对象的后一条不许越过它先发；不同对象之间可以并行，某个对象的暂时性失败只堵它自己这一组，不连带停住其他对象。失败分三类处置：网络错误或 5xx 这类暂时性失败，退避后重试，退避带上限和抖动，别在重连瞬间把积压全砸向服务端；明确的业务拒绝（如校验不通过）不要重试，把条目转成失败态让用户看见、能改、能删；409/412 这类冲突说明服务端版本已变，转冲突态按 FE-CMP-007 呈现，不自动覆盖。登录过期（401）时整队暂停，等重新登录；换了账号登录，旧账号的队列绝不能以新身份发出去（见 FE-API-005）。
5. **结果未确认时先对账，再决定重不重发。** 最危险的时刻是请求发出去了、回执没回来：服务端可能已经落库。此时条目状态是「未确认」；发送途中页面被杀或刷新、条目以「发送中」残留在存储里的，同样按未确认处理——它正是回执可能已丢失的那一条，绝不能当新条目直接重发。重连后先按操作标识查询服务端：已生效就清队并更新本地状态；查无此条且服务端幂等契约成立，才用同一操作标识重发；查不到也无法确认的，保留条目并提示用户，不要换个新标识当新操作再发一遍——那正是重复记录的来源。

#### 原因与典型错误后果

只在内存里攒一个数组、监听 `online` 事件后逐个重发 POST，是最常见的离线队列雏形，也是事故最多的：关页面全丢、多标签页重复发、回执丢失后重发产生两条一模一样的巡检记录，事后还查不清哪条是真的。把 `onLine` 当「已联网」的证明，则会在连着无外网 Wi-Fi 时把队列发个精光、条条失败，又把失败误报成业务拒绝。界面把入队说成「保存成功」更糟：用户放心离开，数据其实还躺在手机里，甚至已被清缓存带走。

#### 正例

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

#### 反例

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

#### 例外与检查边界

支付、扣款、抢占库存这类不可逆或强实时写操作不静默排队，离线时明确告知无法提交并保留填写内容。服务端幂等契约与按操作标识对账查询缺任何一个的接口，不得入队自动重发。队列载荷含敏感信息时，保留期限、退出登录清理与存储保护按业务安全要求收紧，不能为了同步方便长期明文躺在本地。纯只读数据的离线缓存不适用本条。

`tests/unit/doc-examples.test.ts` 从正例提取 `flushOutbox`，用内存中的队列和模拟回执核对重试上限、终态、登录恢复、对账顺序和账号过滤。

断网录入几条后关掉页面重开：条目仍在、状态待同步、界面没宣称已保存。让服务端落库后故意断开回执，重连后应靠对账清队且服务端只有一条记录。队列发送中途让登录过期，整队暂停；换账号登录，旧条目不被发出。制造一条版本冲突，条目转冲突态而不是覆盖服务端新值。

本仓无离线队列实现与服务端幂等契约，持久化、退避与对账的实际行为须在目标应用联调验收；Background Sync 的支持面以核验日 MDN 记载为准，未实测 Firefox/Safari。

#### 依据与边界

- OFFICIAL · MDN · Background Synchronization API（2026-12-27）。Background Synchronization API 允许把同步工作交给 Service Worker 在网络恢复时处理，页面注册带 tag 的 sync 请求，Worker 在 sync 事件中执行发送；该 API 依赖 Service Worker、仅在安全上下文可用。 该 API 非 Baseline，核验时仅 Chromium 系浏览器实现，Firefox 与 Safari 不支持；它只提供「网络恢复了」的触发信号，不存储队列数据、不保证恰好发送一次，不能作为离线队列的唯一机制。
- STANDARD · IETF RFC 9110 — HTTP Semantics（2026-12-30）。RFC 9110 §9.2.2 限制非幂等请求的自动重试。§15.5.2 的 401 表示请求因缺少有效认证凭据而未执行。409 表示请求与目标资源当前状态冲突，412 表示请求头中的前置条件（如 If-Match）求值不成立。 队列顺序、登录暂停是否计入重试次数、退避节奏与对账接口由项目契约定义。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。入队前须有服务端幂等契约与按操作标识对账的查询入口；队列条目带操作标识、载荷、基线版本与状态，界面如实呈现待同步/冲突/失败，不得把入队说成已保存；身份变化时暂停队列，禁止跨身份重放。 支付等不可逆或强实时写操作不适合静默排队；队列中载荷的敏感度与保留期限服从业务与安全约束。

#### 人工评审要点

- 断网录入后杀掉页面重开，队列条目仍在且状态为待同步，界面没有宣称已保存
- 服务端已落库但回执丢失时重连，靠操作标识对账确认已生效，不产生第二条记录
- 队列中途登录过期或切换账号，发送暂停且不以新身份重放旧条目
- 制造版本冲突、连续暂时性失败与多标签页同时冲刷：冲突转冲突态不覆盖、重试有上限与退避、同一条目不被两个页面同时发出

---

<a id="fe-async-001"></a>

### FE-ASYNC-001【强制】过期异步结果不得覆盖当前有效状态

- **English**: Prevent stale asynchronous responses from overwriting active view state
- **Summary**: In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state.
- **适用作用域**：宿主：browser / universal；阶段：client-runtime / test；语言：typescript / javascript（ES2022+）；场景：单视图展示最近一次有效选择或查询结果的异步加载；详情面板快速切换、搜索联想与筛选刷新
- **验证与门禁**：单元测试 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-001`、`FE-UX-001`、`FE-TEST-001`、`FE-API-002`、`FE-VUE-002`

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

#### 原因与典型错误后果

网络延迟具有天然不确定性，先发出的请求完全可能晚于后发出的请求返回。只靠“收到响应就 `setState`”或在 `finally` 中无条件写 `loading = false` 的代码，在真实弱网、代理重试或用户快速点击下会出现：

- 界面标题或选中项已是规则 B，但详情正文却在半秒后被旧请求 A 覆盖，造成严重数据错配；
- B 已成功渲染，迟到的 A 报错把整个详情区替换成错误页；
- B 仍在请求中，A 先结束把加载态提前关掉，页面呈现空白或闪烁；
- 用户清空详情后，旧响应突然重新把旧详情塞回页面。

#### 正例

下面的守卫只管理请求代次和界面状态。传入的 `fetcher` 若读取普通 JSON，须按 `FE-API-001` 在请求层设置覆盖等头和读体的截止时间（总截止做法另见 FE-API-002），并转发守卫传入的取消信号。即便目标不变也应能超时退出，再次调用 `load` 可重试。加载期间保留的旧 `data` 须配合 `loading` 呈现遮蔽/标注，或以 `dataToken` 标明其代次，界面不得把旧结果当当前结果展示。

```ts
export class LatestDetailGuard<T> {
  private activeToken = 0;
  private controller: AbortController | null = null;
  public loading = false;
  public data: T | null = null;
  public dataToken = 0; // data 所属代次（data 为 null 时无意义），界面据此判断旧数据是否仍属当前查询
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
      this.dataToken = token;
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
    this.dataToken = this.activeToken;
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

- **确定性单元测试（`unit`）**：`tests/unit/async-controller.test.ts` 直接测试生产控制器 `examples/rule-explorer/src/controller.ts`，使用可控 Promise 构造无法取消/取消过晚条件下与正文 1–6 逐项对应的场景（1 过期成功不覆盖、2 过期失败不覆盖新成功、3 过期收尾不关新加载态、4 清空后不回填、5 A-B-A 代次区分、6 仅取消不守卫仍须拦截）。
- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.async.spec.ts` 通过 Playwright 网络拦截显式控制请求到达与放行顺序，在真实 Chromium 中验证最终展示内容、加载态与清空态。
- **人工评审边界（`manual`）**：静态工具无法自动识别某次异步请求是否属于单视图最新结果语义，需在评审时核对并发业务语义与所有状态写回点。

#### 依据与边界

- FRAMEWORK · Vue.js Guide — Watchers (Side Effect Cleanup)（2026-12-27）。Vue 官方文档在 Watchers 清理章节中以 AbortController 演示在参数变更时清理旧请求，佐证参数驱动视图存在过期请求竞态问题。 框架清理钩子与 AbortController 主要用于释放网络资源，属于可选优化手段；即使底层无法取消或取消过晚，状态层仍须通过不可复用的请求代次判定过期结果，不能仅依赖框架特定 API。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将单视图最新结果场景下的过期成功、过期失败、过期加载态关闭、清空回填及 A-B-A 重复切换保护列为强制正确性边界。 仅限定于“当前视图只应展示最近一次有效选择或查询”的场景；严禁把“最后一次请求优先”推广到所有并发请求（如独立后台上传、多条并行提交任务等）。

#### 人工评审要点

- 确认状态更新前同时核对请求序号或等效的独立代次令牌，而非仅比较实体 ID（防止 A -> B -> A 连续切换时早期 A 冒充新 A）
- 确认 catch 与 finally 分支同样受当前请求代次守卫，避免旧请求失败覆盖新成功结果或错误关闭新请求的加载态
- 确认用户清空选择、关闭面板或切换路由时使旧令牌失效并取消在途请求，阻断迟到响应回填

---
