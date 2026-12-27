import { RULE_ID_RE, parseRuleDetailDocument, parseRuleIndexDocument } from './contracts.js';
import {
  RuleDataError,
  type RuleDataLoader,
  type RuleDetailDocument,
  type RuleIndexDocument
} from './types.js';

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

/**
 * FE-API-001：按 WHATWG Fetch 可可靠观察的执行阶段分层归类：
 * 1. 先执行 new Request(url, init)，利用 Fetch 标准 Request 构造阶段确定性识别非法 URL、
 *    禁用/非法方法（如 TRACE）、GET/HEAD 携带 body 及非法请求头（request-error），不依赖英文错误消息正则；
 * 2. 检查 signal.aborted 并保留原始 abort reason（含自定义 Error/字符串 reason）；
 * 3. 调用 fetchImpl(request)，将构造成功后的非中止拒绝归类为传输/发送失败（network）；
 * 4. 先核对 HTTP 状态，再按静态端点契约校验 Content-Type，缺失或不符归入 invalid-contract；
 * 5. 分离 response.text()（body-read）与 JSON.parse()（invalid-json）。
 */
export async function fetchJsonChecked(
  fetchImpl: FetchLike,
  url: string,
  init?: RequestInit,
  targetId?: string,
  timeoutMs?: number
): Promise<unknown> {
  // 阶段 1：Request 构造（WHATWG Fetch #dom-global-fetch Step 2）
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
  const externalSignal = init?.signal ?? request.signal;
  if (externalSignal.aborted) {
    throw getAbortReason(externalSignal);
  }

  // 可选总超时边界（FE-API-002：覆盖请求等待响应头与读取完整响应体，finally 释放定时器与监听）
  const hasTimeout = typeof timeoutMs === 'number' && Number.isFinite(timeoutMs) && timeoutMs > 0;
  let timeoutController: AbortController | null = null;
  let timedOut = false;
  let timeoutStage: 'headers' | 'body' = 'headers';
  let timerId: ReturnType<typeof setTimeout> | undefined;
  let onExternalAbort: (() => void) | null = null;
  let timeoutPromise: Promise<never> | null = null;

  if (hasTimeout) {
    timeoutController = new AbortController();
    const ctrl = timeoutController;
    onExternalAbort = () => {
      ctrl.abort(externalSignal.reason);
    };
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    timeoutPromise = new Promise<never>((_resolve, reject) => {
      timerId = setTimeout(() => {
        timedOut = true;
        const timeoutErr = new DOMException(
          `Request timed out after ${timeoutMs}ms (${timeoutStage})`,
          'TimeoutError'
        );
        ctrl.abort(timeoutErr);
        reject(timeoutErr);
      }, timeoutMs);
    });
    // 防止未竞争分支产生未处理拒绝
    timeoutPromise.catch(() => undefined);
  }

  const effectiveRequest = timeoutController
    ? new Request(request, { signal: timeoutController.signal })
    : request;

  try {
    // 阶段 3：发起请求（Fetch 标准对断网/DNS/TLS/CORS/CSP 统一以不透明 TypeError 拒绝，无法可靠细分）
    let response: Response;
    try {
      const fetchTask = fetchImpl(effectiveRequest);
      response = timeoutPromise ? await Promise.race([fetchTask, timeoutPromise]) : await fetchTask;
    } catch (cause) {
      if (externalSignal.aborted) {
        throw getAbortReason(externalSignal, cause);
      }
      if (timedOut) {
        throw new RuleDataError(
          'network',
          targetId
            ? `获取规则 ${targetId} 详情超时（超过 ${timeoutMs}ms 未返回响应头）`
            : `获取规则索引超时（超过 ${timeoutMs}ms 未返回响应头）`,
          { targetId, cause }
        );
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

    // 两个静态端点只接受 application/json，可附一个 UTF-8 charset 参数。
    const contentType = response.headers.get('Content-Type');
    if (
      !contentType ||
      !/^application\/json(?:[ \t]*;[ \t]*charset=(?:utf-8|"utf-8"))?$/i.test(contentType)
    ) {
      // 放弃未读流，清理失败不应覆盖原始契约错误。
      response.body?.cancel().catch(() => undefined);
      const target = targetId ? `规则 ${targetId} 详情` : '规则索引';
      throw new RuleDataError(
        'invalid-contract',
        `${target}的 Content-Type 缺失或不符合 JSON 契约`,
        {
          targetId
        }
      );
    }

    // 阶段 5：读取响应体文本（分离流中断 TypeError 与后续 JSON 语法 SyntaxError，同时保留中止与总超时语义）
    timeoutStage = 'body';
    let rawText: string;
    try {
      const textTask = response.text();
      rawText = timeoutPromise ? await Promise.race([textTask, timeoutPromise]) : await textTask;
    } catch (cause) {
      if (externalSignal.aborted) {
        throw getAbortReason(externalSignal, cause);
      }
      if (timedOut) {
        throw new RuleDataError(
          'body-read',
          targetId
            ? `读取规则 ${targetId} 详情响应体超时（超过 ${timeoutMs}ms 未完成）`
            : `读取规则索引响应体超时（超过 ${timeoutMs}ms 未完成）`,
          { targetId, cause }
        );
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
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
    if (onExternalAbort) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * FE-API-001 正例对应生产函数：完成参数校验、Request 构造、AbortSignal 语义保持、
 * HTTP 状态与媒体类型核验、响应体读取、JSON 解析，并调用 parseRuleDetailDocument 执行 Schema 码点约束与凌霄版业务约束。
 */
export async function fetchRuleDetailChecked(
  fetchImpl: FetchLike,
  url: string,
  expectedRuleId: string,
  signal?: AbortSignal,
  timeoutMs?: number
): Promise<RuleDetailDocument> {
  if (!RULE_ID_RE.test(expectedRuleId)) {
    throw new RuleDataError('request-error', `请求的规则编号格式非法：${expectedRuleId}`, {
      targetId: expectedRuleId
    });
  }
  const payload = await fetchJsonChecked(
    fetchImpl,
    url,
    { ...(signal !== undefined ? { signal } : {}), cache: 'no-store' },
    expectedRuleId,
    timeoutMs
  );
  return parseRuleDetailDocument(payload, expectedRuleId);
}

function resolveEndpointUrl(basePath: string, relativePath: string): string {
  const normalizedBase = basePath.replace(/\/+$/, '');
  const raw = `${normalizedBase}/${relativePath}`;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
    return raw;
  }
  const runtimeBase =
    typeof globalThis.document?.baseURI === 'string' && globalThis.document.baseURI.length > 0
      ? globalThis.document.baseURI
      : typeof globalThis.location?.href === 'string' && globalThis.location.href.length > 0
        ? globalThis.location.href
        : 'http://localhost/';
  return new URL(raw, runtimeBase).href;
}

export const DEFAULT_RULE_LOADER_TIMEOUT_MS = 15_000;

/**
 * 同源 HTTP 数据加载器：直接请求由 scripts/generate.mjs 生成并随 Vite 托管的静态 JSON，
 * 默认施加 15s 显式请求+响应体超时边界（FE-API-002）。
 */
export function createHttpRuleDataLoader(
  fetchImpl: FetchLike = (input, init) => globalThis.fetch(input, init),
  basePath = '.',
  timeoutMs = DEFAULT_RULE_LOADER_TIMEOUT_MS
): RuleDataLoader {
  return {
    async loadIndex(signal?: AbortSignal): Promise<RuleIndexDocument> {
      const payload = await fetchJsonChecked(
        fetchImpl,
        resolveEndpointUrl(basePath, 'index.json'),
        { ...(signal !== undefined ? { signal } : {}), cache: 'no-store' },
        undefined,
        timeoutMs
      );
      return parseRuleIndexDocument(payload);
    },

    async loadRuleDetail(ruleId: string, signal?: AbortSignal): Promise<RuleDetailDocument> {
      const encodedId = encodeURIComponent(ruleId);
      return fetchRuleDetailChecked(
        fetchImpl,
        resolveEndpointUrl(basePath, `rules/${encodedId}.json`),
        ruleId,
        signal,
        timeoutMs
      );
    }
  };
}
