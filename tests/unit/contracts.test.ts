import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import * as contractsModule from '../../examples/rule-explorer/src/contracts.js';
import {
  CONTRACT_MIN_LENGTHS,
  checkContractStringLength,
  countUnicodeCodePoints,
  parseRuleDetailDocument,
  parseRuleIndexDocument
} from '../../examples/rule-explorer/src/contracts.js';
import {
  createHttpRuleDataLoader,
  fetchJsonChecked,
  fetchRuleDetailChecked,
  type FetchLike
} from '../../examples/rule-explorer/src/loader.js';
import { parseSafeMarkdownBlocks } from '../../examples/rule-explorer/src/markdown.js';
import * as typesModule from '../../examples/rule-explorer/src/types.js';
import { RuleDataError, type RuleDetailDocument } from '../../examples/rule-explorer/src/types.js';
import {
  CONTRACT_MIN_LENGTHS as VALIDATOR_MIN_LENGTHS,
  checkContractStringLength as validatorCheckContractStringLength,
  countUnicodeCodePoints as validatorCountUnicodeCodePoints,
  validateHandbook
} from '../../scripts/lib/rule-validator.mjs';

const repoRoot = path.resolve(import.meta.dirname, '../..');

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

function loadRealIndexRaw(): Record<string, unknown> {
  return JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'generated/explorer/index.json'), 'utf8')
  ) as Record<string, unknown>;
}

function loadRealDetailRaw(ruleId: string): Record<string, unknown> {
  return JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'generated/explorer/rules', `${ruleId}.json`), 'utf8')
  ) as Record<string, unknown>;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

interface CompiledFeApi001Example {
  fetchJsonChecked: (
    fetchImpl: FetchLike,
    url: string,
    init?: RequestInit,
    targetId?: string
  ) => Promise<unknown>;
  fetchRuleDetailChecked: (
    fetchImpl: FetchLike,
    url: string,
    expectedRuleId: string,
    signal?: AbortSignal
  ) => Promise<RuleDetailDocument>;
}

// 编译正式代码块，反例的全局 fetch 由测试传入，避免访问外部服务。
function compileFeApi001Section(
  section: 'compliantExamples' | 'nonCompliantExamples',
  fetchImpl: FetchLike
): Record<string, unknown> {
  const detail = loadRealDetailRaw('FE-API-001') as {
    sections: Record<typeof section, string>;
  };
  const blocks = parseSafeMarkdownBlocks(detail.sections[section]);
  const codeBlock = blocks.find((b) => b.kind === 'code' && b.lang === 'ts');
  if (!codeBlock || codeBlock.kind !== 'code') {
    throw new Error(`Failed to extract TypeScript code block from FE-API-001 ${section}`);
  }

  const transpiled = ts.transpileModule(codeBlock.text, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      strict: true
    }
  });

  const exportsObj: Record<string, unknown> = {};
  const localRequire = (specifier: string): unknown => {
    if (specifier === './contracts.js') return contractsModule;
    if (specifier === './types.js') return typesModule;
    throw new Error(`Unexpected import in FE-API-001 doc example: ${specifier}`);
  };

  const runner = new Function('require', 'exports', 'fetch', transpiled.outputText) as (
    req: (spec: string) => unknown,
    exp: Record<string, unknown>,
    fetch: FetchLike
  ) => void;
  runner(localRequire, exportsObj, fetchImpl);
  return exportsObj;
}

function loadCompiledFeApi001DocExample(): CompiledFeApi001Example {
  const exportsObj = compileFeApi001Section('compliantExamples', globalThis.fetch);
  if (
    typeof exportsObj.fetchJsonChecked !== 'function' ||
    typeof exportsObj.fetchRuleDetailChecked !== 'function'
  ) {
    throw new Error(
      'FE-API-001 doc example did not export fetchJsonChecked and fetchRuleDetailChecked'
    );
  }

  return {
    fetchJsonChecked: exportsObj.fetchJsonChecked as CompiledFeApi001Example['fetchJsonChecked'],
    fetchRuleDetailChecked:
      exportsObj.fetchRuleDetailChecked as CompiledFeApi001Example['fetchRuleDetailChecked']
  };
}

function compileJsonSchema(schemaRelPath: string) {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const schema = JSON.parse(fs.readFileSync(path.join(repoRoot, schemaRelPath), 'utf8')) as Record<
    string,
    unknown
  >;
  return ajv.compile(schema);
}

describe('FE-API-001 & D: HTTP stages, AbortSignal reasons, Schema parity, and executable doc example', () => {
  it('validates the real generated explorer index and all formal rule detail JSON contracts against both Schema and runtime parsers', () => {
    const validateIndexSchema = compileJsonSchema('schemas/rule-index.schema.json');
    const validateDetailSchema = compileJsonSchema('schemas/rule-detail.schema.json');
    const handbookRes = validateHandbook(repoRoot, { checkFileRefs: false });
    expect(handbookRes.valid).toBe(true);
    const expectedCount = handbookRes.data?.rules.length ?? 0;
    expect(expectedCount).toBeGreaterThanOrEqual(11);

    const rawIndex = loadRealIndexRaw();
    expect(validateIndexSchema(rawIndex)).toBe(true);
    const indexDoc = parseRuleIndexDocument(rawIndex);
    expect(indexDoc.totalRules).toBe(expectedCount);
    expect(indexDoc.rules).toHaveLength(expectedCount);

    for (const item of indexDoc.rules) {
      const rawDetail = loadRealDetailRaw(item.id);
      expect(validateDetailSchema(rawDetail)).toBe(true);
      const detail = parseRuleDetailDocument(rawDetail, item.id);
      expect(detail.id).toBe(item.id);
      expect(detail.level).toBe(item.level);
    }
  });

  for (const endpoint of ['index', 'detail'] as const) {
    it.each(['loader', 'doc example'])(
      `checks ${endpoint} Content-Type before reading identical valid JSON bytes in %s`,
      async (implementation) => {
        const id = 'FE-API-001';
        const index = endpoint === 'index';
        const payload = index ? loadRealIndexRaw() : loadRealDetailRaw(id);
        // 字符串会让 Response 自动补 text/plain。使用字节才能覆盖真正缺失的响应头。
        const bytes = new TextEncoder().encode(JSON.stringify(payload));
        const doc = loadCompiledFeApi001DocExample();
        const load = (fetch: FetchLike) => {
          if (implementation === 'loader') {
            const loader = createHttpRuleDataLoader(fetch);
            return index ? loader.loadIndex() : loader.loadRuleDetail(id);
          }
          return index
            ? doc.fetchJsonChecked(fetch, 'https://example.invalid/index.json', {
                cache: 'no-store'
              })
            : doc.fetchRuleDetailChecked(fetch, `https://example.invalid/rules/${id}.json`, id);
        };

        for (const type of [
          'application/json',
          'application/json; charset=utf-8',
          'Application/JSON; Charset="UTF-8"'
        ]) {
          const response = new Response(bytes, { headers: { 'Content-Type': type } });
          await expect(
            load(async () => response),
            type
          ).resolves.toEqual(payload);
        }

        for (const type of [
          'text/html',
          null,
          'application/jsonp',
          'application/problem+json',
          'application/json; charset=iso-8859-1',
          'application/json; charset=utf-8; charset=utf-8',
          'application/json, text/html'
        ]) {
          const headers = new Headers();
          if (type !== null) headers.set('Content-Type', type);
          const response = new Response(bytes, { headers });
          const text = vi.spyOn(response, 'text');
          const json = vi.spyOn(response, 'json');
          const error = await load(async () => response).then(
            () => null,
            (reason: unknown) => reason
          );
          const label = type ?? 'missing Content-Type';
          expect(text, label).not.toHaveBeenCalled();
          expect(json, label).not.toHaveBeenCalled();
          expect(error, label).toBeInstanceOf(RuleDataError);
          expect(error, label).toMatchObject({
            kind: 'invalid-contract',
            targetId: index ? undefined : id,
            message: expect.stringContaining('Content-Type')
          });
        }
      }
    );
  }

  it('reproduces the FE-API-001 counterexample accepting HTML or missing Content-Type', async () => {
    const detail = loadRealDetailRaw('FE-API-001');
    const bytes = new TextEncoder().encode(JSON.stringify(detail));
    for (const headers of [new Headers({ 'Content-Type': 'text/html' }), new Headers()]) {
      const example = compileFeApi001Section(
        'nonCompliantExamples',
        async () => new Response(bytes, { headers })
      );
      const unsafe = example.fetchRuleDetailUnsafe as (url: string) => Promise<unknown>;
      await expect(unsafe('https://example.invalid/rules/FE-API-001.json')).resolves.toEqual(
        detail
      );
    }
  });

  it('matches error classification identically between production loader.ts and the executed FE-API-001 doc example (D)', async () => {
    const docExample = loadCompiledFeApi001DocExample();
    const realDetail = loadRealDetailRaw('FE-API-001');
    const implementations = [
      {
        name: 'production loader.ts',
        fetchJson: fetchJsonChecked,
        fetchDetail: fetchRuleDetailChecked
      },
      {
        name: 'FE-API-001 doc example',
        fetchJson: docExample.fetchJsonChecked,
        fetchDetail: docExample.fetchRuleDetailChecked
      }
    ];

    const nativeFetch: FetchLike = (input, init) => globalThis.fetch(input, init);
    const noopFetch: FetchLike = async () => makeJsonResponse(realDetail);

    for (const impl of implementations) {
      // 1. 原生 fetch 下非法 URL http://[ -> request-error（Request 构造阶段）
      await expect(
        impl.fetchDetail(nativeFetch, 'http://[', 'FE-API-001'),
        `${impl.name}: invalid URL http://[`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'request-error'
      );

      // 2. 禁用 HTTP 方法 TRACE -> request-error
      await expect(
        impl.fetchJson(nativeFetch, 'https://example.invalid/rules/FE-API-001.json', {
          method: 'TRACE'
        }),
        `${impl.name}: forbidden method TRACE`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'request-error'
      );

      // 3. 非法 HTTP 方法名 -> request-error
      await expect(
        impl.fetchJson(nativeFetch, 'https://example.invalid/rules/FE-API-001.json', {
          method: 'BAD METHOD'
        }),
        `${impl.name}: invalid method`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'request-error'
      );

      // 4. GET 携带 body -> request-error
      await expect(
        impl.fetchJson(noopFetch, 'https://example.invalid/index.json', {
          method: 'GET',
          body: 'illegal'
        }),
        `${impl.name}: GET with body`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'request-error'
      );

      // 5. 非法请求头名 -> request-error
      await expect(
        impl.fetchJson(noopFetch, 'https://example.invalid/index.json', {
          headers: { 'bad header': '1' }
        }),
        `${impl.name}: invalid header`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'request-error'
      );

      // 6. 非法规则编号参数 -> request-error
      await expect(
        impl.fetchDetail(noopFetch, 'https://example.invalid/rules/bad.json', 'NOT-A-RULE-ID'),
        `${impl.name}: invalid ruleId`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'request-error'
      );

      // 7. 自定义 AbortSignal.abort(new Error('test')) -> 必须原样保留该 Error，绝不误报为 network 或 request-error
      const customErrReason = new Error('test');
      let fetchCalledOnPreAborted = false;
      const spyFetch: FetchLike = async () => {
        fetchCalledOnPreAborted = true;
        return makeJsonResponse(realDetail);
      };
      await expect(
        impl.fetchDetail(
          spyFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001',
          AbortSignal.abort(customErrReason)
        ),
        `${impl.name}: custom Error abort reason`
      ).rejects.toBe(customErrReason);
      expect(fetchCalledOnPreAborted).toBe(false);

      // 8. 自定义字符串 abort reason 与默认 AbortSignal.abort() -> 原样保留
      await expect(
        impl.fetchDetail(
          spyFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001',
          AbortSignal.abort('user-cancelled-custom')
        ),
        `${impl.name}: custom string abort reason`
      ).rejects.toBe('user-cancelled-custom');

      await expect(
        impl.fetchDetail(
          spyFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001',
          AbortSignal.abort()
        ),
        `${impl.name}: default AbortError`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof DOMException && err.name === 'AbortError'
      );

      // 9. 请求在途期间由外部以自定义 reason 中止（fetch 阶段与读体阶段均须保留 reason）
      const midAc = new AbortController();
      const midReason = new Error('aborted-mid-fetch');
      const abortingFetch: FetchLike = async () => {
        midAc.abort(midReason);
        throw midReason;
      };
      await expect(
        impl.fetchDetail(
          abortingFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001',
          midAc.signal
        ),
        `${impl.name}: mid-flight custom abort reason`
      ).rejects.toBe(midReason);

      const bodyAc = new AbortController();
      const bodyAbortReason = new Error('aborted-during-body-read');
      const abortingBodyFetch: FetchLike = async () => {
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            bodyAc.abort(bodyAbortReason);
            controller.error(bodyAbortReason);
          }
        });
        return new Response(stream, {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      };
      await expect(
        impl.fetchDetail(
          abortingBodyFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001',
          bodyAc.signal
        ),
        `${impl.name}: body-read custom abort reason`
      ).rejects.toBe(bodyAbortReason);

      // 10. Request 构造成功后的非中止 fetch 拒绝 -> network
      const netFailFetch: FetchLike = async () => {
        throw new TypeError('Failed to fetch');
      };
      await expect(
        impl.fetchDetail(
          netFailFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001'
        ),
        `${impl.name}: transport TypeError`
      ).rejects.toSatisfy((err: unknown) => err instanceof RuleDataError && err.kind === 'network');

      // 11. HTTP 500 / 204 / 205 / 304 -> http
      for (const status of [500, 204, 205, 304]) {
        const httpFetch: FetchLike = async () =>
          new Response(status === 500 ? 'Internal error' : null, { status });
        await expect(
          impl.fetchJson(httpFetch, 'https://example.invalid/index.json'),
          `${impl.name}: index HTTP ${status} takes precedence over Content-Type`
        ).rejects.toMatchObject({ kind: 'http', httpStatus: status });
        await expect(
          impl.fetchDetail(
            httpFetch,
            'https://example.invalid/rules/FE-API-001.json',
            'FE-API-001'
          ),
          `${impl.name}: HTTP ${status}`
        ).rejects.toSatisfy(
          (err: unknown) =>
            err instanceof RuleDataError && err.kind === 'http' && err.httpStatus === status
        );
      }

      // 12. HTTP 200 响应体流读取中断 -> body-read（绝不误报为 invalid-json）
      const streamErrorFetch: FetchLike = async () => {
        const brokenStream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.error(new TypeError('stream interrupted mid-transfer'));
          }
        });
        return new Response(brokenStream, {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      };
      await expect(
        impl.fetchDetail(
          streamErrorFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001'
        ),
        `${impl.name}: body-read stream failure`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'body-read'
      );

      // 13. 非法 JSON -> invalid-json
      const badJsonFetch: FetchLike = async () =>
        new Response('{not-valid-json', { headers: { 'Content-Type': 'application/json' } });
      await expect(
        impl.fetchDetail(
          badJsonFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001'
        ),
        `${impl.name}: invalid JSON`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'invalid-json'
      );

      // 14. 失败后重试恢复正常
      let attempts = 0;
      const recoverableFetch: FetchLike = async () => {
        attempts += 1;
        return attempts === 1
          ? new Response('Temporary 503', { status: 503 })
          : makeJsonResponse(realDetail);
      };
      await expect(
        impl.fetchDetail(
          recoverableFetch,
          'https://example.invalid/rules/FE-API-001.json',
          'FE-API-001'
        )
      ).rejects.toSatisfy(
        (err: unknown) =>
          err instanceof RuleDataError && err.kind === 'http' && err.httpStatus === 503
      );
      const recovered = await impl.fetchDetail(
        recoverableFetch,
        'https://example.invalid/rules/FE-API-001.json',
        'FE-API-001'
      );
      expect(recovered.id).toBe('FE-API-001');
    }
  });

  it('enforces exact Schema-to-runtime parity on rule-detail.schema.json boundary inputs for both production parser and FE-API-001 doc example (D)', async () => {
    const validateDetailSchema = compileJsonSchema('schemas/rule-detail.schema.json');
    const docExample = loadCompiledFeApi001DocExample();
    const baseDetail = loadRealDetailRaw('FE-API-001');
    const baseTsDetail = loadRealDetailRaw('FE-TS-001');

    const schemaInvalidCases: Array<{
      name: string;
      expectedRuleId: string;
      payload: unknown;
    }> = [
      {
        name: '4-field partial object',
        expectedRuleId: 'FE-API-001',
        payload: {
          id: 'FE-API-001',
          titleZh: '仅四字段对象',
          titleEn: 'Only four fields',
          level: '强制'
        }
      },
      {
        name: 'short titleZh ("X", minLength 4)',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), titleZh: 'X' }
      },
      {
        name: 'short titleEn ("abc", minLength 4)',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), titleEn: 'abc' }
      },
      {
        name: 'short summaryEn ("too short", minLength 12)',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), summaryEn: 'too short' }
      },
      {
        name: 'short chapterTitleZh ("章", minLength 2)',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), chapterTitleZh: '章' }
      },
      {
        name: 'short domainNameZh ("域", minLength 2)',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), domainNameZh: '域' }
      },
      {
        name: 'short sections.specification (<10 chars)',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sections as Record<string, unknown>).specification = '123456789';
          return d;
        })()
      },
      {
        name: 'short sections.rationale (<10 chars)',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sections as Record<string, unknown>).rationale = 'short';
          return d;
        })()
      },
      {
        name: 'short sections.compliantExamples (<10 chars)',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sections as Record<string, unknown>).compliantExamples = 'tiny';
          return d;
        })()
      },
      {
        name: 'short sections.nonCompliantExamples (<10 chars)',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sections as Record<string, unknown>).nonCompliantExamples = 'tiny';
          return d;
        })()
      },
      {
        name: 'short sections.exceptionsDetail (<10 chars)',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sections as Record<string, unknown>).exceptionsDetail = 'tiny';
          return d;
        })()
      },
      {
        name: 'short sections.verificationBoundary (<10 chars)',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sections as Record<string, unknown>).verificationBoundary = 'tiny';
          return d;
        })()
      },
      {
        name: 'extra top-level property (additionalProperties: false)',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), unexpectedExtra: true }
      },
      {
        name: 'extra nested property on scope',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.scope as Record<string, unknown>).extraScope = 'x';
          return d;
        })()
      },
      {
        name: 'extra nested property on sections',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sections as Record<string, unknown>).extraSection = '0123456789abcdef';
          return d;
        })()
      },
      {
        name: 'extra nested property on exceptions',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.exceptions as Record<string, unknown>).extraExc = true;
          return d;
        })()
      },
      {
        name: 'extra nested property on verification',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.verification as Record<string, unknown>).extraVer = true;
          return d;
        })()
      },
      {
        name: 'extra nested property on verification.checkers[0]',
        expectedRuleId: 'FE-TS-001',
        payload: (() => {
          const d = deepClone(baseTsDetail);
          (
            (d.verification as Record<string, unknown>).checkers as Array<Record<string, unknown>>
          )[0]!.extraChecker = 1;
          return d;
        })()
      },
      {
        name: 'extra nested property on sources[0]',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          (d.sources as Array<Record<string, unknown>>)[0]!.extraSource = 'x';
          return d;
        })()
      },
      {
        name: 'missing required field sections',
        expectedRuleId: 'FE-API-001',
        payload: (() => {
          const d = deepClone(baseDetail);
          delete d.sections;
          return d;
        })()
      },
      {
        name: 'illegal level enum',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), level: '极强制' }
      },
      {
        name: 'wrong type for relatedRules',
        expectedRuleId: 'FE-API-001',
        payload: { ...deepClone(baseDetail), relatedRules: 'FE-TS-001' }
      }
    ];

    for (const tc of schemaInvalidCases) {
      expect(validateDetailSchema(tc.payload), `Schema should reject: ${tc.name}`).toBe(false);
      expect(
        () => parseRuleDetailDocument(tc.payload, tc.expectedRuleId),
        `Production parser should reject: ${tc.name}`
      ).toThrow(RuleDataError);

      await expect(
        docExample.fetchRuleDetailChecked(
          async () => makeJsonResponse(tc.payload),
          `https://example.invalid/rules/${tc.expectedRuleId}.json`,
          tc.expectedRuleId
        ),
        `FE-API-001 doc example should reject: ${tc.name}`
      ).rejects.toSatisfy(
        (err: unknown) => err instanceof RuleDataError && err.kind === 'invalid-contract'
      );
    }

    // Schema 之外的业务不变量：响应结构合法但返回目标 ID 错配 -> 生产加载器与文档正例均拒绝
    const htmlDetail = loadRealDetailRaw('FE-HTML-001');
    expect(validateDetailSchema(htmlDetail)).toBe(true);
    const mismatchLoader = createHttpRuleDataLoader(async () => makeJsonResponse(htmlDetail));
    await expect(mismatchLoader.loadRuleDetail('FE-API-001')).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof RuleDataError &&
        err.kind === 'invalid-contract' &&
        err.message.includes('FE-API-001') &&
        err.message.includes('FE-HTML-001')
    );
    await expect(
      docExample.fetchRuleDetailChecked(
        async () => makeJsonResponse(htmlDetail),
        'https://example.invalid/rules/FE-API-001.json',
        'FE-API-001'
      )
    ).rejects.toSatisfy(
      (err: unknown) => err instanceof RuleDataError && err.kind === 'invalid-contract'
    );
  });

  it('enforces exact Schema-to-runtime parity plus business invariants on rule-index.schema.json (D)', () => {
    const validateIndexSchema = compileJsonSchema('schemas/rule-index.schema.json');
    const base = loadRealIndexRaw();
    const baseRules = base.rules as Array<Record<string, unknown>>;

    const schemaInvalidIndexCases: Array<{ name: string; payload: unknown }> = [
      {
        name: 'short rules[0].titleZh ("X", minLength 4)',
        payload: {
          ...deepClone(base),
          rules: baseRules.map((r, i) => (i === 0 ? { ...r, titleZh: 'X' } : r))
        }
      },
      {
        name: 'short rules[0].titleEn ("abc", minLength 4)',
        payload: {
          ...deepClone(base),
          rules: baseRules.map((r, i) => (i === 0 ? { ...r, titleEn: 'abc' } : r))
        }
      },
      {
        name: 'short rules[0].summaryEn ("short", minLength 12)',
        payload: {
          ...deepClone(base),
          rules: baseRules.map((r, i) => (i === 0 ? { ...r, summaryEn: 'short' } : r))
        }
      },
      {
        name: 'short rules[0].chapterTitleZh ("章", minLength 2)',
        payload: {
          ...deepClone(base),
          rules: baseRules.map((r, i) => (i === 0 ? { ...r, chapterTitleZh: '章' } : r))
        }
      },
      {
        name: 'short rules[0].domainNameZh ("域", minLength 2)',
        payload: {
          ...deepClone(base),
          rules: baseRules.map((r, i) => (i === 0 ? { ...r, domainNameZh: '域' } : r))
        }
      },
      {
        name: 'extra top-level field on index root',
        payload: { ...deepClone(base), unexpectedRootField: 123 }
      },
      {
        name: 'extra field on rules[0] item',
        payload: {
          ...deepClone(base),
          rules: baseRules.map((r, i) => (i === 0 ? { ...r, extraItemField: true } : r))
        }
      },
      {
        name: 'negative levelCounts',
        payload: { ...deepClone(base), levelCounts: { 强制: -1, 推荐: 1, 参考: 1 } }
      },
      {
        name: 'decimal and negative-decimal levelCounts',
        payload: { ...deepClone(base), levelCounts: { 强制: 9.5, 推荐: 1, 参考: -0.5 } }
      }
    ];

    for (const tc of schemaInvalidIndexCases) {
      expect(validateIndexSchema(tc.payload), `Index schema should reject: ${tc.name}`).toBe(false);
      expect(
        () => parseRuleIndexDocument(tc.payload),
        `Production index parser should reject: ${tc.name}`
      ).toThrow(RuleDataError);
    }

    // Schema 之外的业务不变量：重复 ID、compactId 不一致、detailPath 不一致、计数总和正确但分布错配
    const dupRules = [...baseRules];
    dupRules[1] = { ...baseRules[0] };
    expect(() => parseRuleIndexDocument({ ...base, rules: dupRules })).toThrow(/重复规则 ID/);

    const badCompactRules = baseRules.map((r, i) =>
      i === 0 ? { ...r, compactId: 'wrongcompactid' } : r
    );
    expect(() => parseRuleIndexDocument({ ...base, rules: badCompactRules })).toThrow(/compactId/);

    const badDetailPathRules = baseRules.map((r, i) =>
      i === 0 ? { ...r, detailPath: 'rules/FE-OTHER-999.json' } : r
    );
    expect(() => parseRuleIndexDocument({ ...base, rules: badDetailPathRules })).toThrow(
      /detailPath/
    );

    const badCounts = {
      强制: Math.max(0, (base.levelCounts as Record<string, number>)['强制']! - 1),
      推荐: (base.levelCounts as Record<string, number>)['推荐']! + 1,
      参考: (base.levelCounts as Record<string, number>)['参考']!
    };
    expect(() =>
      parseRuleIndexDocument({
        ...base,
        levelCounts: badCounts
      })
    ).toThrow(/分布/);
  });

  it('counts Unicode code points identically across contracts.ts, rule-validator.mjs, and Ajv 8.20.0 minLength without grapheme collapsing or normalization (P1-R3)', () => {
    expect(VALIDATOR_MIN_LENGTHS).toEqual(CONTRACT_MIN_LENGTHS);

    const ajv = new Ajv({ allErrors: true, strict: false });
    const checkAjvMinLength = (sample: string, minLength: number): boolean => {
      const validate = ajv.compile({ type: 'string', minLength });
      return Boolean(validate(sample));
    };

    const samples: Array<{
      label: string;
      text: string;
      expectedUtf16: number;
      expectedCodePoints: number;
    }> = [
      { label: 'BMP Chinese', text: '规则检查', expectedUtf16: 4, expectedCodePoints: 4 },
      {
        label: 'Supplementary CJK ("𠮷规则": 3 code points, 4 UTF-16 units)',
        text: '𠮷规则',
        expectedUtf16: 4,
        expectedCodePoints: 3
      },
      {
        label: 'Supplementary CJK exact 4 ("𠮷规则检": 4 code points, 5 UTF-16 units)',
        text: '𠮷规则检',
        expectedUtf16: 5,
        expectedCodePoints: 4
      },
      {
        label: 'Two emoji ("😀😀": 2 code points, 4 UTF-16 units)',
        text: '😀😀',
        expectedUtf16: 4,
        expectedCodePoints: 2
      },
      {
        label: 'Combining accent sequence ("e\\u0301ab": 3 graphemes, 4 code points)',
        text: 'e\u0301ab',
        expectedUtf16: 4,
        expectedCodePoints: 4
      },
      {
        label: 'Combining accent below 4 ("e\\u0301a": 2 graphemes, 3 code points)',
        text: 'e\u0301a',
        expectedUtf16: 3,
        expectedCodePoints: 3
      },
      {
        label: 'ZWJ family emoji ("👨‍👩‍👧‍👦": 1 grapheme, 7 code points, 11 UTF-16 units)',
        text: '👨‍👩‍👧‍👦',
        expectedUtf16: 11,
        expectedCodePoints: 7
      },
      {
        label: 'Skin-tone emoji ("👍🏽": 1 grapheme, 2 code points, 4 UTF-16 units)',
        text: '👍🏽',
        expectedUtf16: 4,
        expectedCodePoints: 2
      },
      {
        label: 'Lone high surrogate + ASCII ("\\ud800a": 2 code units/points)',
        text: '\ud800a',
        expectedUtf16: 2,
        expectedCodePoints: 2
      },
      {
        label: 'Leading whitespace + 3 BMP (" 规则检": raw 4, trimmed 3)',
        text: ' 规则检',
        expectedUtf16: 4,
        expectedCodePoints: 4
      },
      {
        label: 'Padded supplementary exact 4 (" 𠮷规则检 ": raw 6, trimmed 4)',
        text: ' 𠮷规则检 ',
        expectedUtf16: 7,
        expectedCodePoints: 6
      }
    ];

    for (const s of samples) {
      expect(s.text.length, `${s.label} UTF-16 length`).toBe(s.expectedUtf16);
      expect(countUnicodeCodePoints(s.text), `${s.label} runtime code points`).toBe(
        s.expectedCodePoints
      );
      expect(validatorCountUnicodeCodePoints(s.text), `${s.label} validator code points`).toBe(
        s.expectedCodePoints
      );

      // 与 Ajv 8.20.0 minLength 逐点对齐（临界值 N 与 N+1）
      expect(
        checkAjvMinLength(s.text, s.expectedCodePoints),
        `${s.label} Ajv accepts minLength=${s.expectedCodePoints}`
      ).toBe(true);
      expect(
        checkAjvMinLength(s.text, s.expectedCodePoints + 1),
        `${s.label} Ajv rejects minLength=${s.expectedCodePoints + 1}`
      ).toBe(false);

      // 运行时与源校验的分层长度检查结果必须完全一致
      for (const threshold of [2, 4, 10, 12]) {
        expect(
          checkContractStringLength(s.text, threshold),
          `${s.label} threshold=${threshold} runtime vs validator`
        ).toEqual(validatorCheckContractStringLength(s.text, threshold));
      }
    }
  });

  it('enforces Unicode code-point minLength and trimmed business bounds across all 16 detail and index field positions (P1-R3)', async () => {
    const validateDetailSchema = compileJsonSchema('schemas/rule-detail.schema.json');
    const validateIndexSchema = compileJsonSchema('schemas/rule-index.schema.json');
    const docExample = loadCompiledFeApi001DocExample();
    const baseDetail = loadRealDetailRaw('FE-API-001');
    const baseIndex = loadRealIndexRaw();

    interface UnicodeMatrixCase {
      readonly category: string;
      readonly value: string;
      readonly expectSchemaValid: boolean;
      readonly expectRuntimeValid: boolean;
      readonly reason: string;
    }

    function buildUnicodeCasesForThreshold(minLen: number): UnicodeMatrixCase[] {
      const cases: UnicodeMatrixCase[] = [
        {
          category: 'bmp-below-min',
          value: '规'.repeat(minLen - 1),
          expectSchemaValid: false,
          expectRuntimeValid: false,
          reason: `BMP ${minLen - 1} code points < Schema minLength ${minLen}`
        },
        {
          category: 'bmp-exact-min',
          value: '规'.repeat(minLen),
          expectSchemaValid: true,
          expectRuntimeValid: true,
          reason: `BMP exact ${minLen} code points satisfies Schema & business bounds`
        },
        {
          category: 'bmp-above-min',
          value: '规'.repeat(minLen + 1),
          expectSchemaValid: true,
          expectRuntimeValid: true,
          reason: `BMP ${minLen + 1} code points satisfies Schema & business bounds`
        },
        {
          category: 'supplementary-exact-min',
          value: `𠮷${'规'.repeat(minLen - 1)}`,
          expectSchemaValid: true,
          expectRuntimeValid: true,
          reason: `Supplementary char + ${minLen - 1} BMP = exact ${minLen} code points (UTF-16 ${minLen + 1})`
        },
        {
          category: 'supplementary-utf16-trap-below-min',
          value: minLen === 2 ? '𠮷' : `𠮷${'规'.repeat(minLen - 2)}`,
          expectSchemaValid: false,
          expectRuntimeValid: false,
          reason: `UTF-16 length equals ${minLen}, but Unicode code points (${minLen - 1}) < Schema minLength ${minLen}`
        },
        {
          category: 'combining-below-min',
          value: minLen === 2 ? 'a' : `e\u0301${'a'.repeat(minLen - 3)}`,
          expectSchemaValid: false,
          expectRuntimeValid: false,
          reason: `Combining sequence totals ${minLen - 1} code points < Schema minLength ${minLen}`
        },
        {
          category: 'combining-and-multicodepoint-exact-min',
          value:
            minLen === 2
              ? 'e\u0301'
              : minLen === 4
                ? 'e\u0301ab'
                : minLen === 10
                  ? '👨‍👩‍👧‍👦e\u0301a'
                  : '👨‍👩‍👧‍👦👍🏽e\u0301x',
          expectSchemaValid: true,
          expectRuntimeValid: true,
          reason: `Counts Unicode code points (exact ${minLen}) rather than grapheme clusters and does not NFC-normalize`
        },
        {
          category: 'whitespace-only-raw-ge-min',
          value: ' '.repeat(minLen),
          expectSchemaValid: true,
          expectRuntimeValid: false,
          reason: `Raw code points (${minLen}) passes Schema minLength, but Lingxiao business rule rejects blank-only strings`
        },
        {
          category: 'padded-trimmed-below-min',
          value: ` ${'规'.repeat(minLen - 1)}`,
          expectSchemaValid: true,
          expectRuntimeValid: false,
          reason: `Raw code points (${minLen}) passes Schema minLength, but trimmed code points (${minLen - 1}) fails Lingxiao non-whitespace rule`
        },
        {
          category: 'padded-trimmed-exact-min',
          value: ` 𠮷${'规'.repeat(minLen - 1)} `,
          expectSchemaValid: true,
          expectRuntimeValid: true,
          reason: `Leading/trailing whitespace with ${minLen} non-whitespace code points satisfies both Schema and business bounds without mutating text`
        }
      ];

      if (minLen === 2) {
        cases.push({
          category: 'multicodepoint-emoji-skin-tone-exact-2',
          value: '👍🏽',
          expectSchemaValid: true,
          expectRuntimeValid: true,
          reason: 'Skin-tone emoji 👍🏽 has 1 grapheme cluster but 2 Unicode code points (== 2)'
        });
      }
      if (minLen === 4) {
        cases.push({
          category: 'two-emoji-utf16-4-codepoints-2',
          value: '😀😀',
          expectSchemaValid: false,
          expectRuntimeValid: false,
          reason: 'Two emoji 😀😀 have UTF-16 length 4 but only 2 Unicode code points (< 4)'
        });
      }
      if (minLen === 10) {
        cases.push({
          category: 'zwj-family-emoji-utf16-11-codepoints-7',
          value: '👨‍👩‍👧‍👦',
          expectSchemaValid: false,
          expectRuntimeValid: false,
          reason:
            'ZWJ family emoji 👨‍👩‍👧‍👦 has UTF-16 length 11 (>= 10) but only 7 Unicode code points (< 10)'
        });
      }

      return cases;
    }

    type DetailFieldSpec = {
      readonly position: string;
      readonly minLen: number;
      readonly apply: (doc: Record<string, unknown>, val: string) => void;
      readonly read: (doc: RuleDetailDocument) => string;
    };

    const detailFieldPositions: readonly DetailFieldSpec[] = [
      {
        position: 'detail.titleZh',
        minLen: CONTRACT_MIN_LENGTHS.titleZh,
        apply: (d, v) => {
          d.titleZh = v;
        },
        read: (d) => d.titleZh
      },
      {
        position: 'detail.titleEn',
        minLen: CONTRACT_MIN_LENGTHS.titleEn,
        apply: (d, v) => {
          d.titleEn = v;
        },
        read: (d) => d.titleEn
      },
      {
        position: 'detail.summaryEn',
        minLen: CONTRACT_MIN_LENGTHS.summaryEn,
        apply: (d, v) => {
          d.summaryEn = v;
        },
        read: (d) => d.summaryEn
      },
      {
        position: 'detail.chapterTitleZh',
        minLen: CONTRACT_MIN_LENGTHS.chapterTitleZh,
        apply: (d, v) => {
          d.chapterTitleZh = v;
        },
        read: (d) => d.chapterTitleZh
      },
      {
        position: 'detail.domainNameZh',
        minLen: CONTRACT_MIN_LENGTHS.domainNameZh,
        apply: (d, v) => {
          d.domainNameZh = v;
        },
        read: (d) => d.domainNameZh
      },
      ...(
        [
          'specification',
          'rationale',
          'compliantExamples',
          'nonCompliantExamples',
          'exceptionsDetail',
          'verificationBoundary'
        ] as const
      ).map((secKey): DetailFieldSpec => ({
        position: `detail.sections.${secKey}`,
        minLen: CONTRACT_MIN_LENGTHS.section,
        apply: (d, v) => {
          (d.sections as Record<string, unknown>)[secKey] = v;
        },
        read: (d) => d.sections[secKey]
      }))
    ];

    type IndexFieldSpec = {
      readonly position: string;
      readonly minLen: number;
      readonly key: 'titleZh' | 'titleEn' | 'summaryEn' | 'chapterTitleZh' | 'domainNameZh';
    };

    const indexFieldPositions: readonly IndexFieldSpec[] = [
      { position: 'index.rules[0].titleZh', minLen: CONTRACT_MIN_LENGTHS.titleZh, key: 'titleZh' },
      { position: 'index.rules[0].titleEn', minLen: CONTRACT_MIN_LENGTHS.titleEn, key: 'titleEn' },
      {
        position: 'index.rules[0].summaryEn',
        minLen: CONTRACT_MIN_LENGTHS.summaryEn,
        key: 'summaryEn'
      },
      {
        position: 'index.rules[0].chapterTitleZh',
        minLen: CONTRACT_MIN_LENGTHS.chapterTitleZh,
        key: 'chapterTitleZh'
      },
      {
        position: 'index.rules[0].domainNameZh',
        minLen: CONTRACT_MIN_LENGTHS.domainNameZh,
        key: 'domainNameZh'
      }
    ];

    // 确认完整覆盖 11 个详情位置 + 5 个索引位置 = 16 个字段位置
    expect(detailFieldPositions.length + indexFieldPositions.length).toBe(16);

    // 1. 验证 11 个详情字段位置（Ajv Schema + 生产解析器 + 编译执行的 FE-API-001 文档正例）
    for (const fieldSpec of detailFieldPositions) {
      const cases = buildUnicodeCasesForThreshold(fieldSpec.minLen);
      for (const tc of cases) {
        const payload = deepClone(baseDetail);
        fieldSpec.apply(payload, tc.value);
        const desc = `${fieldSpec.position} [${tc.category}] (${tc.reason})`;

        const schemaValid = Boolean(validateDetailSchema(payload));
        expect(schemaValid, `Ajv Schema: ${desc}`).toBe(tc.expectSchemaValid);

        if (tc.expectRuntimeValid) {
          const parsed = parseRuleDetailDocument(payload, 'FE-API-001');
          // 必须原样保留字符串，不得静默 trim 或 Unicode 归一化
          expect(fieldSpec.read(parsed), `Production parser verbatim: ${desc}`).toBe(tc.value);

          const docParsed = await docExample.fetchRuleDetailChecked(
            async () => makeJsonResponse(payload),
            'https://example.invalid/rules/FE-API-001.json',
            'FE-API-001'
          );
          expect(fieldSpec.read(docParsed), `FE-API-001 doc example verbatim: ${desc}`).toBe(
            tc.value
          );
        } else {
          expect(
            () => parseRuleDetailDocument(payload, 'FE-API-001'),
            `Production parser reject: ${desc}`
          ).toThrow(RuleDataError);

          await expect(
            docExample.fetchRuleDetailChecked(
              async () => makeJsonResponse(payload),
              'https://example.invalid/rules/FE-API-001.json',
              'FE-API-001'
            ),
            `FE-API-001 doc example reject: ${desc}`
          ).rejects.toSatisfy(
            (err: unknown) => err instanceof RuleDataError && err.kind === 'invalid-contract'
          );
        }

        // 不变量：凡 Schema 拒绝的输入，生产运行时绝不可接受
        if (!schemaValid) {
          expect(tc.expectRuntimeValid, `Schema-invalid must never pass runtime: ${desc}`).toBe(
            false
          );
        }
      }
    }

    // 2. 验证 5 个索引字段位置（Ajv Schema + 生产解析器）
    for (const fieldSpec of indexFieldPositions) {
      const cases = buildUnicodeCasesForThreshold(fieldSpec.minLen);
      for (const tc of cases) {
        const payload = deepClone(baseIndex);
        ((payload.rules as Array<Record<string, unknown>>)[0] as Record<string, unknown>)[
          fieldSpec.key
        ] = tc.value;
        const desc = `${fieldSpec.position} [${tc.category}] (${tc.reason})`;

        const schemaValid = Boolean(validateIndexSchema(payload));
        expect(schemaValid, `Ajv Index Schema: ${desc}`).toBe(tc.expectSchemaValid);

        if (tc.expectRuntimeValid) {
          const parsed = parseRuleIndexDocument(payload);
          expect(parsed.rules[0]?.[fieldSpec.key], `Index parser verbatim: ${desc}`).toBe(tc.value);
        } else {
          expect(() => parseRuleIndexDocument(payload), `Index parser reject: ${desc}`).toThrow(
            RuleDataError
          );
        }

        if (!schemaValid) {
          expect(tc.expectRuntimeValid, `Index Schema-invalid must never pass: ${desc}`).toBe(
            false
          );
        }
      }
    }
  });

  it('continues strictly rejecting whitespace-only verification.checkers[].ruleKey at runtime while accepting real checker ruleKeys (P1-R4 D1)', async () => {
    const docExample = loadCompiledFeApi001DocExample();
    const realJsDetail = loadRealDetailRaw('FE-JS-001');
    const realTsDetail = loadRealDetailRaw('FE-TS-001');
    const realCssDetail = loadRealDetailRaw('FE-CSS-001');

    // 真实规则键（含 @、/、-）在生产解析器与编译正例中保持原样通过
    for (const [ruleId, rawDetail, expectedKey] of [
      ['FE-JS-001', realJsDetail, 'no-unsafe-finally'],
      ['FE-TS-001', realTsDetail, '@typescript-eslint/no-floating-promises'],
      ['FE-CSS-001', realCssDetail, 'declaration-block-no-duplicate-properties']
    ] as const) {
      const prodParsed = parseRuleDetailDocument(rawDetail, ruleId);
      expect(prodParsed.verification.checkers[0]?.ruleKey).toBe(expectedKey);

      const docParsed = await docExample.fetchRuleDetailChecked(
        async () => makeJsonResponse(rawDetail),
        `https://example.invalid/rules/${ruleId}.json`,
        ruleId
      );
      expect(docParsed.verification.checkers[0]?.ruleKey).toBe(expectedKey);
    }

    // 注入纯空白 ruleKey（ASCII 空格、全角 U+3000 空格、混合空白）-> 运行时与正例继续严格拒绝
    for (const blankKey of ['  ', '\u3000\u3000', ' \t\u3000 ']) {
      const brokenJs = deepClone(realJsDetail);
      (
        (brokenJs.verification as Record<string, unknown>).checkers as Array<
          Record<string, unknown>
        >
      )[0]!.ruleKey = blankKey;

      expect(() => parseRuleDetailDocument(brokenJs, 'FE-JS-001')).toThrow(
        /verification\.checkers\[0\]\.ruleKey 不能为纯空白字符串/
      );

      await expect(
        docExample.fetchRuleDetailChecked(
          async () => makeJsonResponse(brokenJs),
          'https://example.invalid/rules/FE-JS-001.json',
          'FE-JS-001'
        )
      ).rejects.toSatisfy(
        (err: unknown) =>
          err instanceof RuleDataError &&
          err.kind === 'invalid-contract' &&
          err.message.includes('verification.checkers[0].ruleKey 不能为纯空白字符串')
      );
    }
  });
});
