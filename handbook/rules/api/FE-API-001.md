---
id: FE-API-001
titleZh: 使用外部响应数据前验证 HTTP 结果及数据契约
titleEn: Validate HTTP outcomes and runtime data contracts before consuming external responses
summaryEn: Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status and media type checks, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes.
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
  languageVersion: ES2022+ / TypeScript 6.0 (strict)
  frameworks: []
  metaFrameworks: []
  scenarios:
    - Fetch API 与外部 JSON 接口响应消费
    - 同源静态索引与按需详情 JSON 读取
sources:
  - key: whatwg-fetch-standard
    basis: 'WHATWG Fetch Standard（2.2.3 Statuses、5.3 Body mixin、5.4 Request class、5.5 Response class、5.6 Fetch methods / #dom-global-fetch / #abort-fetch）规定：fetch(input, init) 先调用 Request 构造器解析 URL、方法、请求头与 body（失败则拒绝），再检查 signal.aborted 并以 signal.reason 拒绝；构造成功后发包阶段的断网、DNS、TLS、CORS 或 CSP 阻断均以不透明 TypeError 拒绝；收到 4xx/5xx 时正常 resolve 且 response.ok 仅判定 200-299；204/205/304 属于 null body status；读取/解析 body 可能因流错误或 body 不可用抛出 TypeError、因中止以 reason 拒绝或因非法 JSON 抛出 SyntaxError。'
    boundary: 'Fetch 标准并不定义统一的业务错误分类枚举（将各阶段归类为 request-error/network/http/body-read/invalid-json/invalid-contract 是凌霄版工程约定，不是 WHATWG 强制要求）；Fetch 标准也不在 JS 层细分 DNS/TLS/CORS/断网等传输故障，因此禁止用浏览器或 Node 英文错误消息正则伪造细分契约；具体状态码与空响应体规则须由接口契约界定。'
  - key: whatwg-dom-abortsignal
    basis: 'WHATWG DOM Living Standard（AbortSignal #dom-abortsignal-aborted / #dom-abortsignal-reason / #dom-abortsignal-abort）规定：AbortSignal.abort(reason) 允许传入任意自定义 reason（如普通 Error 或字符串），仅在未提供 reason 时默认构造 AbortError DOMException。'
    boundary: '数据访问层接收外部 AbortSignal 时必须基于 signal.aborted 识别取消并保留原始 signal.reason，不得因 reason.name !== "AbortError" 而将其误归类为网络失败或请求构造错误。'
  - key: ts-handbook-everyday-types
    basis: 'TypeScript 官方手册 Everyday Types 明确指出：类型断言（as）在编译期会被完全擦除，不会生成任何运行期检查。'
    boundary: 'TypeScript strict 编译检查仅保障程序内部类型一致，无法约束外部网络或静态文件实际返回的字节内容。'
  - key: ts-handbook-narrowing
    basis: 'TypeScript 官方手册 Narrowing 说明应通过运行期类型守卫（typeof、in、类型谓词与显式检查函数）将外部 unknown 载荷安全收窄为强类型领域对象。'
    boundary: '该来源仅界定 TypeScript 编译期类型收窄与运行期类型守卫模式本身；JSON Schema minLength 长度语义由 JSON Schema Draft-07 与 Ajv 来源界定，纯空白拒绝、trim() 有效长度与生成前一致性等额外要求归属凌霄版 LX 工程约束。'
  - key: json-schema-draft-07-validation
    basis: 'JSON Schema Validation Draft-07（draft-handrews-json-schema-validation-01，§6.3.2 minLength、§6.1.2 enum、§6.3.3 pattern、§6.5.3 required、§6.5.6 additionalProperties）规定：minLength 的字符串长度按 RFC 7159 定义的 Unicode 字符（码点）数量计算，而非 UTF-16 码元数量（JS String.length）。'
    boundary: 'JSON Schema Draft-07 仅规定结构契约与原始字符串 Unicode 码点长度下限，并不要求拒绝纯空白字符串或校验 trim() 后的有效长度；超出 Schema 的非空白业务约束与业务不变量属于凌霄版 LX 工程要求，不可包装为 JSON Schema 强制规定。'
  - key: ajv-json-schema-minlength
    basis: 'Ajv 官方 JSON Schema 文档（#maxlength-minlength）明确说明：minLength/maxLength 将 Unicode 代理对计为单个字符，并将由多个码点组成的字素簇（grapheme clusters）按码点数计为多个字符。'
    boundary: '用于明确字素簇不合并与代理对按码点计数的工具行为口径；仅对应 Schema 长度关键词校验，不涵盖业务层非空白校验或数据不变量。'
  - key: ajv-ucs2length-source
    basis: '经核对 Ajv v8.20.0 源码（lib/runtime/ucs2length.ts 与 lib/vocabularies/validation/limitLength.ts）及本仓锁定安装的 node_modules/ajv@8.20.0：默认选项下 minLength 调用 ucs2length，将合法 UTF-16 高/低代理对（0xD800–0xDBFF + 0xDC00–0xDFFF）计为 1、BMP 字符与孤立代理码元各计为 1，不执行 Unicode 归一化或字素簇折叠。'
    boundary: '本仓运行期解析器与源校验器据此与锁定的 Ajv 8.20.0 保持精确一致；该源码行为属于特定校验器版本实现细节，不替代业务非空白约束或跨版本假设。'
  - key: rfc-9110-http-semantics
    basis: 'RFC 9110 §8.3 说明 Content-Type 指明表示的媒体类型，缺少时接收方可视为二进制或检查数据。§15.4.5 的 304 表示条件请求可复用已有表示，§15.3.3 的 202 表示接受处理而非处理完成。'
    boundary: 'HTTP 并未要求所有端点拒绝缺少 Content-Type 的响应。状态码也无法替代端点的业务回执。'
  - key: rfc-8259-json
    basis: RFC 8259 §8.1 和 §11 规定开放系统间交换的 JSON 采用 UTF-8，注册媒体类型为 application/json，未定义 charset 参数。
    boundary: 本样板接受常见的 UTF-8 参数写法，不要求服务器附带该参数。其他 JSON 媒体类型能否使用由具体端点约定。
  - key: lx-engineering-policy
    basis: '凌霄版在 WHATWG Fetch、TypeScript Narrowing 与 JSON Schema 之上附加三类自主工程业务约束：（1）按可观察阶段区分错误，并在读取前拒绝缺失或不符合索引、详情契约的媒体类型；（2）拒绝纯空白字符串（含 ASCII 空白与全角空格 U+3000 等）、要求带阈值字段在 trim() 后仍至少包含阈值个 Unicode 码点且不静默归一化或篡改原始文本，并在源文档校验（scripts/lib/rule-validator.mjs）、生成器（scripts/lib/generator-core.mjs）与运行时（examples/rule-explorer/src/contracts.ts）三端同步执行；（3）索引 ID 唯一性、compactId/detailPath 对齐、levelCounts 分布对齐及详情返回 ID 与请求目标一致。'
    boundary: '上述额外业务约束与生成前一致性治理属于凌霄版自主工程要求，并非 WHATWG Fetch、JSON Schema 或 TypeScript 的普遍强制规定；任何源数据在生成阶段即须满足全部业务约束，禁止生成运行时无法加载的派生文件。'
verification:
  methods:
    - type
    - unit
    - browser
    - manual
  coverage: partial
  coverageSummary: 'TypeScript strict（type）防止未收窄的 unknown 直接消费；单元测试（unit）直接执行生产 loader.ts / contracts.ts，覆盖 Request 构造错误、AbortSignal 自定义 reason、fetch 传输拒绝、HTTP 500/204/205/304、读体前的媒体类型核验、流读取中断、非法 JSON、业务不变量与全部 16 个长度阈值字段位置（11 个详情位置 + 5 个索引位置）的 Ajv 8.20.0 Unicode 码点与非空白边界，同时提取编译本条正例验证阶段错误分类与上述 11 个详情字段位置，并在源/生成校验测试中验证向运行时的双向一致；真实 Chromium 测试（browser）包含无 Mock 真实生成文件加载（real.spec.ts）、真实 HTTP 索引与详情媒体类型拒绝和重试（async.spec.ts），以及受控异常注入（async.spec.ts）——其中 Unicode 非法长度（"𠮷规则"/"😀😀"）在 320px/1280px 双视口验证拒绝与重试恢复，索引/详情 HTTP 500、重复 ID 索引与普通短标题在默认 1280×720 视口验证拒绝与重试恢复，额外字段详情、非法 JSON、HTTP 204、流读取中断与 ID 错配在默认视口验证错误分类与拒绝；跨服务全量接口契约完整性仍需人工评审（manual）。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/contracts.test.ts
    - tests/unit/handbook-validation.test.ts
    - tests/e2e/rule-explorer.real.spec.ts
    - tests/e2e/rule-explorer.async.spec.ts
  manualReviewPoints:
    - 确认 fetch 封装通过显式 new Request(url, init) 阶段而非浏览器/Node 英文错误消息正则区分请求构造错误与传输拒绝
    - 确认传入自定义 AbortSignal.abort(reason) 时原样保留 reason，不会误报为网络中断或非法请求
    - '确认运行时解析器按 Unicode 码点（与 Ajv 8.20.0 minLength 一致，不用 String.length UTF-16 码元计数）拒绝正式 JSON Schema 判为无效的数据（含 minLength、additionalProperties: false 与嵌套字段），且未用 response.json() as DomainType 绕过校验'
    - 确认源文档校验与生成器同步执行“trim 后至少 N 个非空白 Unicode 码点”等额外业务约束，不会产出客户端拒绝加载的派生 JSON
    - 核对状态通过后、读取前是否校验 Content-Type。用合法字节配错类型或缺头，确认拒绝展示，修复后能绕过错误缓存重试。
    - 确认接口契约允许无响应体（如 204/205）时不会无条件解析 JSON，而要求 JSON 的接口显式拒绝 204/205/304
exceptions:
  allowed: true
  summary: '对不返回 JSON 响应体的接口（如 204 No Content、205 Reset Content、HEAD、二进制流下载）按其实际内容类型与状态契约校验，不套用 JSON 解析流程。'
  conditions:
    - '接口明确约定返回 204 No Content 或 205 Reset Content 等 null body status 时，应校验状态码与必要响应头而非读取 JSON 体'
    - '下载二进制流（Blob/ArrayBuffer）或纯文本接口，应校验状态码、预期 Content-Type、流读取完整性及必要大小/格式边界'
  approvalAndVerification: '按接口契约在数据访问层显式声明预期状态码集合与响应解析器，并用单元测试覆盖构造错误、自定义中止、失败状态、无响应体、流中断与 Schema 边界损坏数据分支。'
relatedRules:
  - FE-TS-001
  - FE-ASYNC-001
  - FE-UX-001
  - FE-API-004
  - FE-API-005
  - FE-API-008
  - FE-API-002
  - FE-JS-001
keywords:
  zh:
    - 数据契约
    - 运行时校验
    - HTTP状态码
    - 媒体类型
    - 请求构造
    - 响应体读取
    - AbortSignal
    - 类型收窄
    - 非法JSON
    - 类型断言
  en:
    - data contract
    - runtime validation
    - fetch response
    - Content-Type
    - media type
    - request construction
    - abort reason
    - body read error
    - type narrowing
    - invalid json
    - type assertion
---

## 正文规定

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

## 原因与典型错误后果

按 WHATWG Fetch 标准（`2.2.3 Statuses`、`5.3 Body mixin`、`5.4 Request class`、`5.5 Response class`、`5.6 Fetch methods`）与 WHATWG DOM 标准（`AbortSignal`）：

- `fetch(input, init)` 在发包前第一步就会调用 `new Request(input, init)`；若不显式分出 `Request` 构造阶段，而是把 `fetch()` 抛出的所有 `TypeError` 用英文错误消息正则去猜“是不是 URL 或方法错了”，会因不同浏览器/Node 版本的英文文案差异产生误判（例如遗漏 `TRACE` 或非法方法名），把调用方编程错误混成“网络异常”；
- `AbortSignal.abort(new Error('test'))` 产生的拒绝原因是一个普通 `Error`（`name === 'Error'` 而非 `'AbortError'`）；若仅检查 `error.name === 'AbortError'` 而忽略 `signal.aborted` / `signal.reason`，会把正常取消误报为网络故障；
- 收到 `404` 或 `500` 时 `fetch()` 仍会 resolve，而 `204`/`205`/`304` 属于无响应体状态，直接 `response.json()` 会混入语法错或空体错；
- 调用 `response.json()` 会把流读取中断（`TypeError`）与字节流非法 JSON（`SyntaxError`）耦合在同一步；
- TypeScript 的 `as RuleDetailDocument` 在编译后完全擦除；若运行时长度校验误用 `String.length`（UTF-16 码元数），包含补充平面字符的 `"𠮷规则"`（3 码点、UTF-16 长度 4）或 `"😀😀"`（2 码点、UTF-16 长度 4）会被 Ajv Schema 拒绝却被运行时误接受；反之，若只在客户端追加 `trim()` 非空白长度约束而未在源文档与生成器同步校验，带前导空格的 `" 规则检"`（原始 4 码点、trim 后 3 码点）会通过生成阶段却在浏览器运行期加载失败。

## 正例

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

## 反例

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

## 例外与不适用条件

- 约定返回 `204 No Content`（如删除成功）或 `205 Reset Content` 的接口，应由契约显式放行对应状态码并跳过 JSON 体解析。若应用自行处理条件读取并直接收到 `304 Not Modified`，只能在存在匹配的可复用表示时结合缓存恢复数据。缺少缓存时应重新获取或报告异常，不得把 `304` 当成新的 JSON 或空列表。
- 经构建工具静态打包内联进代码且已有构建期 Schema 校验的本地常量，不属于运行期外部网络响应；但通过同源 HTTP 请求按需读取的静态 JSON（如本仓 `index.json` 与 `rules/<id>.json`）仍属于外部响应，必须遵守本条。

## 检查方式与覆盖边界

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
