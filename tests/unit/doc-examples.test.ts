import { getEventListeners } from 'node:events';
import { createServer } from 'node:http';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { ESLint } from 'eslint';
import ts from 'typescript';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchJsonChecked, type FetchLike } from '../../examples/rule-explorer/src/loader.js';
import {
  parseSafeMarkdownBlocks,
  type MarkdownBlock
} from '../../examples/rule-explorer/src/markdown.js';
import { RuleDataError } from '../../examples/rule-explorer/src/types.js';
import { createDeferred } from './deferred.js';

const repoRoot = path.resolve(import.meta.dirname, '../..');
const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      const nmDir = path.join(dir, 'node_modules');
      if (fs.existsSync(nmDir)) {
        const stat = fs.lstatSync(nmDir);
        if (stat.isSymbolicLink()) {
          fs.unlinkSync(nmDir);
        } else if (stat.isDirectory()) {
          for (const entry of fs.readdirSync(nmDir)) {
            const p = path.join(nmDir, entry);
            const es = fs.lstatSync(p);
            if (es.isSymbolicLink()) {
              fs.unlinkSync(p);
            }
          }
        }
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function extractPositiveCodeBlocks(ruleId: string): Array<{ lang: string; text: string }> {
  const detailPath = path.join(repoRoot, 'generated/explorer/rules', `${ruleId}.json`);
  const detail = JSON.parse(fs.readFileSync(detailPath, 'utf8')) as {
    sections: { compliantExamples: string };
  };
  const blocks = parseSafeMarkdownBlocks(detail.sections.compliantExamples);
  return blocks
    .filter((b): b is Extract<MarkdownBlock, { readonly kind: 'code' }> => b.kind === 'code')
    .map((b) => ({ lang: b.lang, text: b.text }));
}

function compileTsCodeBlock(
  sourceText: string,
  requireResolver: (specifier: string) => unknown
): Record<string, unknown> {
  const transpiled = ts.transpileModule(sourceText, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      strict: true
    }
  });
  const exportsObj: Record<string, unknown> = {};
  const runner = new Function('require', 'exports', transpiled.outputText) as (
    req: (spec: string) => unknown,
    exp: Record<string, unknown>
  ) => void;
  runner(requireResolver, exportsObj);
  return exportsObj;
}

async function flushMicrotasks(rounds = 8): Promise<void> {
  for (let i = 0; i < rounds; i += 1) {
    await Promise.resolve();
  }
}

describe('FE-SEC-002 public configuration and FE-ENG-002 clipboard example', () => {
  const secBlocks = extractPositiveCodeBlocks('FE-SEC-002').filter((block) => block.lang === 'ts');
  const secExample = compileTsCodeBlock(
    secBlocks.find((block) => block.text.includes('readPublicConfig'))!.text,
    () => {
      throw new Error('FE-SEC-002 example must not import modules');
    }
  );
  const engBlocks = extractPositiveCodeBlocks('FE-ENG-002').filter((block) => block.lang === 'ts');
  const engExample = compileTsCodeBlock(engBlocks[0]!.text, () => {
    throw new Error('FE-ENG-002 example must not import modules');
  });
  const readPublicConfig = secExample.readPublicConfig as (
    env: Record<string, string | undefined>
  ) => { apiBaseUrl: string; appEnv: string };
  const copyShareLink = engExample.copyShareLink as (url: string) => Promise<string>;

  it('checks an absolute HTTP(S) API URL and rejects missing or invalid configuration', () => {
    expect(
      readPublicConfig({
        VITE_API_BASE_URL: 'https://api.example.test/v1',
        VITE_APP_ENV: 'development'
      })
    ).toEqual({
      apiBaseUrl: 'https://api.example.test/v1',
      appEnv: 'development'
    });
    expect(() => readPublicConfig({ VITE_API_BASE_URL: 'https://api.example.test/v1' })).toThrow(
      'Missing or unsupported VITE_APP_ENV value: (missing)'
    );
    expect(
      readPublicConfig({
        VITE_API_BASE_URL: 'http://localhost:3000',
        VITE_APP_ENV: 'staging'
      })
    ).toEqual({ apiBaseUrl: 'http://localhost:3000', appEnv: 'staging' });

    for (const value of [
      undefined,
      '',
      'https://',
      'https://bad host/',
      'ftp://api.example.test'
    ]) {
      expect(() =>
        readPublicConfig({ VITE_API_BASE_URL: value, VITE_APP_ENV: 'development' })
      ).toThrow('Missing or invalid public config: VITE_API_BASE_URL');
    }
    expect(() =>
      readPublicConfig({
        VITE_API_BASE_URL: 'https://api.example.test',
        VITE_APP_ENV: 'qa'
      })
    ).toThrow('Missing or unsupported VITE_APP_ENV value: qa');
  });

  it('reports success, falls back on permission denial, and rethrows other clipboard errors', async () => {
    const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const restoreNavigator = () => {
      if (originalNavigator) {
        Object.defineProperty(globalThis, 'navigator', originalNavigator);
      } else {
        delete (globalThis as { navigator?: unknown }).navigator;
      }
    };

    try {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
      await expect(copyShareLink('https://example.test/share')).resolves.toBe('manual-fallback');

      const writes: string[] = [];
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { clipboard: { writeText: async (value: string) => writes.push(value) } }
      });
      await expect(copyShareLink('https://example.test/share')).resolves.toBe('copied');
      expect(writes).toEqual(['https://example.test/share']);

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          clipboard: {
            writeText: async () => {
              throw { name: 'NotAllowedError' };
            }
          }
        }
      });
      await expect(copyShareLink('https://example.test/share')).resolves.toBe('manual-fallback');

      const unknownError = new Error('clipboard transport failed');
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: {
          clipboard: {
            writeText: async () => {
              throw unknownError;
            }
          }
        }
      });
      await expect(copyShareLink('https://example.test/share')).rejects.toBe(unknownError);
    } finally {
      restoreNavigator();
    }
  });
});

describe('FE-UX-008 list feedback from the handbook', () => {
  it('keeps the retry action available for an unknown state', () => {
    const blocks = extractPositiveCodeBlocks('FE-UX-008');
    expect(blocks.map((block) => block.lang)).toEqual(['html', 'js']);
    const { renderListStatus } = new Function(
      `${blocks[1]!.text}\nreturn { renderListStatus };`
    )() as {
      renderListStatus: (
        output: { textContent: string },
        retryButton: { hidden: boolean },
        state: Record<string, unknown>,
        reportUnknown: (kind: unknown) => void
      ) => void;
    };
    const output = { textContent: '' };
    const retryButton = { hidden: true };
    const reported: unknown[] = [];

    renderListStatus(output, retryButton, { kind: 'future-state' }, (kind) => reported.push(kind));

    expect(output.textContent).toBe('状态暂时无法确认，请重试');
    expect(retryButton.hidden).toBe(false);
    expect(reported).toEqual(['future-state']);
  });

  it.each([false, true])(
    'distinguishes an empty page from an empty query (filtered=%s)',
    (filtered) => {
      const blocks = extractPositiveCodeBlocks('FE-UX-008');
      expect(blocks.map((block) => block.lang)).toEqual(['html', 'js']);
      const describeList = new Function(`${blocks[1]!.text}\nreturn describeList;`)() as (
        state: Record<string, unknown>
      ) => string;
      const first = { kind: 'loaded', rows: [], filtered, firstPage: true };
      const later = { ...first, firstPage: false };
      for (const empty of [first, later]) {
        expect(describeList({ ...empty, next: 't' })).toBe('本页暂无账单，可继续加载');
        expect(describeList({ ...empty, rows: [12, 13], next: 't' })).toBe('本页显示 2 笔');
      }
      expect(describeList({ ...later, next: null })).toBe('本页没有更多账单');
      expect(describeList(first)).toBe(filtered ? '当前条件没有匹配的账单' : '本账期还没有账单');
      expect(describeList({ kind: 'loading' })).toBe('正在查询账单…');
      expect(describeList({ kind: 'error', publicMessage: '无法查看账单' })).toBe('无法查看账单');
    }
  );
});

describe('FE-SSR-003 Nuxt handler and key contracts', () => {
  const detail = JSON.parse(
    fs.readFileSync(path.join(repoRoot, 'generated/explorer/rules/FE-SSR-003.json'), 'utf8')
  ) as {
    sections: { compliantExamples: string };
    verification: { manualReviewPoints: string[] };
    sources: { type: string; basis: string }[];
  };

  it('bounds the detail example to the two-argument handler and forwards its signal', async () => {
    const block = extractPositiveCodeBlocks('FE-SSR-003').find((b) => b.lang === 'vue');
    const script = block?.text.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)?.[1];
    if (!script) throw new Error('Missing Nuxt detail setup');
    // 只复现签名。框架的真实 SSR、水合、截止时间与重试由 verify:examples 独立验证。
    const vueRequire = createRequire(path.join(repoRoot, 'examples/vue-nuxt/package.json'));
    const setup = compileTsCodeBlock(
      script.replace(
        'const route = useRoute();',
        'export async function setup(route, useAsyncData, $fetch) {'
      ) + '\n}',
      (id) => {
        if (id === 'vue') return vueRequire(id) as unknown;
        throw new Error(`Unexpected import: ${id}`);
      }
    ).setup as (route: unknown, useAsyncData: unknown, fetch: unknown) => Promise<void>;
    type Handler = (app: object, context?: { signal: AbortSignal }) => Promise<unknown>;
    const register = vi.fn<
      (key: () => string, handler: Handler, options: { timeout: number }) => object
    >(() => ({}));
    const rule = { id: 'FE-JS-001', title: '规则一', summary: '公开摘要' };
    const fetch = vi.fn(async () => rule);
    const { reactive } = vueRequire('vue') as { reactive: <T extends object>(value: T) => T };
    const route = reactive({ params: { id: rule.id } });
    await setup(route, register, fetch);
    const [key, handler, options] = register.mock.calls[0]!;
    expect(key()).toBe('rule-detail-FE-JS-001');
    expect(options.timeout).toBe(8_000);
    await expect(handler({})).rejects.toBeInstanceOf(TypeError);
    expect(fetch).not.toHaveBeenCalled();
    const { signal } = new AbortController();
    await expect(handler({}, { signal })).resolves.toEqual(rule);
    expect(fetch).toHaveBeenCalledWith('/api/rules/FE-JS-001', { signal, retry: 0 });
    route.params.id = 'FE-JS-002';
    expect(key()).toBe('rule-detail-FE-JS-002');
    await expect(handler({}, { signal })).rejects.toThrow('详情与目标不匹配');
    expect(detail.sections.compliantExamples.split('```vue')[0]).toContain('4.2.0');
  });

  it('reuses only matching initial payload for the fixed-key list and fetches on refresh', async () => {
    const block = extractPositiveCodeBlocks('FE-SSR-003').find((item) => item.lang === 'ts');
    if (!block) throw new Error('Missing fixed-key list example');

    type Result = { page: number; filter: string };
    type Cache = Record<string, Result>;
    type CacheApp = { isHydrating: boolean; payload: { data: Cache }; static: { data: Cache } };
    type Cause = 'initial' | 'watch' | 'refresh:manual' | 'refresh:hook';
    type Options = {
      timeout: number;
      dedupe: string;
      getCachedData?: (key: string, app: CacheApp, context: { cause: Cause }) => Result | undefined;
    };
    const page = { value: 1 };
    const filter = { value: 'all' };
    const state = {
      data: { value: undefined as Result | undefined },
      status: { value: 'idle' },
      refresh: vi.fn(async () => undefined)
    };
    const watch = vi.fn<(inputs: object[], callback: () => Promise<void>) => void>();
    const register = vi.fn<
      (
        key: string,
        handler: (app: CacheApp, ctx: { signal: AbortSignal }) => Result,
        options: Options
      ) => typeof state
    >(() => state);
    const readPage = vi.fn<(page: number, filter: string, signal: AbortSignal) => Result>(
      (page, filter) => ({ page, filter })
    );
    const setup = compileTsCodeBlock(
      'export async function setup(page, filter, useAsyncData, readPage, computed, watch) {\n' +
        block.text +
        '\nreturn visiblePage;\n}',
      (id) => {
        throw new Error(`Unexpected import: ${id}`);
      }
    ).setup as (
      page: object,
      filter: object,
      register: unknown,
      readPage: unknown,
      computed: (read: () => unknown) => { readonly value: unknown },
      watch: unknown
    ) => Promise<{ readonly value: unknown }>;
    const visible = await setup(
      page,
      filter,
      register,
      readPage,
      (read) => ({
        get value() {
          return read();
        }
      }),
      watch
    );

    const [key, handler, options] = register.mock.calls[0]!;
    const initial = { page: 1, filter: 'all' };
    const payload = { data: { [key]: initial } };
    const staticPayload = { data: { [key]: { ...initial } } };
    const app = { isHydrating: true, payload, static: staticPayload };
    expect(options.getCachedData?.(key, app, { cause: 'initial' })).toBe(initial);
    app.isHydrating = false;
    expect(options.getCachedData?.(key, app, { cause: 'initial' })).toBe(staticPayload.data[key]);
    expect(
      options.getCachedData?.(key, { ...app, static: { data: {} } }, { cause: 'initial' })
    ).toBeUndefined();
    for (const cause of ['watch', 'refresh:manual', 'refresh:hook'] as const) {
      expect(options.getCachedData?.(key, app, { cause })).toBeUndefined();
    }

    state.data.value = initial;
    state.status.value = 'success';
    expect(visible.value).toEqual(initial);
    page.value = 2;
    expect(options.getCachedData?.(key, app, { cause: 'initial' })).toBeUndefined();
    expect(visible.value).toBeNull();
    filter.value = 'open';
    const { signal } = new AbortController();
    state.data.value = handler(app, { signal });
    expect(readPage).toHaveBeenCalledExactlyOnceWith(2, 'open', signal);
    for (const status of ['pending', 'error']) {
      state.status.value = status;
      expect(visible.value).toBeNull();
    }
    state.status.value = 'success';
    expect(visible.value).toEqual({ page: 2, filter: 'open' });
    expect(options).toMatchObject({ timeout: 8_000, dedupe: 'cancel' });
    expect(options).not.toHaveProperty('watch');
    expect(watch).toHaveBeenCalledExactlyOnceWith([page, filter], expect.any(Function));
    expect(state.refresh).not.toHaveBeenCalled();
    await watch.mock.calls[0]![1]();
    expect(state.refresh).toHaveBeenCalledTimes(1);
  });

  it('distinguishes independent results from a refreshed single list in policy and review points', () => {
    for (const text of [
      detail.sources.find((source) => source.type === 'LX')?.basis,
      detail.verification.manualReviewPoints.join(' ')
    ]) {
      expect(text).toContain('独立');
      expect(text).toMatch(/固定键.*(监听|watch).*刷新/);
    }
  });
});

describe('R4-A FE-VUE-002 executable positive examples (Vue 3.5+ and Vue 3.0-3.4 compat modules)', () => {
  const vueNuxtNodeModules = path.join(repoRoot, 'examples/vue-nuxt/node_modules');
  const hasVueInstalled = fs.existsSync(path.join(vueNuxtNodeModules, 'vue/package.json'));

  it('keeps Vue 3.5+ and Vue 3.0-3.4 compat positive code blocks strictly separated without shared onWatcherCleanup import', () => {
    const blocks = extractPositiveCodeBlocks('FE-VUE-002').filter((b) => b.lang === 'ts');
    expect(blocks.length).toBe(2);
    expect(blocks[0]!.text).toContain('onWatcherCleanup');
    expect(blocks[1]!.text).not.toMatch(/import\s*\{[^}]*onWatcherCleanup[^}]*\}\s*from\s*'vue'/);
    expect(blocks[1]!.text).toContain('onCleanup');
    // 两个正例均不得包含无校验 as RuleDetail 断言
    expect(blocks[0]!.text).not.toContain('as RuleDetail');
    expect(blocks[1]!.text).not.toContain('as RuleDetail');
  });

  it.skipIf(!hasVueInstalled)(
    'blocks delayed-body A->B overwrite, A->B->A stale race, malformed payloads, target clearing, and effectScope disposal in BOTH extracted Vue composables against locked Vue 3.5.47',
    async () => {
      const vueRequire = createRequire(path.join(repoRoot, 'examples/vue-nuxt/package.json'));
      const vueMod = vueRequire('vue') as {
        ref: <T>(value: T) => { value: T };
        effectScope: () => {
          run: <T>(fn: () => T) => T | undefined;
          stop: () => void;
        };
      };

      const blocks = extractPositiveCodeBlocks('FE-VUE-002').filter((b) => b.lang === 'ts');
      expect(blocks.length).toBe(2);

      const vue35Exports = compileTsCodeBlock(blocks[0]!.text, (spec) => {
        if (spec === 'vue') return vueMod;
        throw new Error(`Unexpected import in FE-VUE-002 block 0: ${spec}`);
      });
      const compatExports = compileTsCodeBlock(blocks[1]!.text, (spec) => {
        if (spec === 'vue') return vueMod;
        throw new Error(`Unexpected import in FE-VUE-002 block 1: ${spec}`);
      });

      type ComposableFn = (
        ruleId: { value: string | null },
        fetchImpl: FetchLike,
        timeoutMs?: number
      ) => {
        retry: () => void;
        detail: { value: { readonly id: string; readonly title: string } | null };
        loading: { value: boolean };
        errorMessage: { value: string | null };
      };

      const implementations: Array<{ name: string; fn: ComposableFn }> = [
        { name: 'useRuleDetailVue35', fn: vue35Exports.useRuleDetailVue35 as ComposableFn },
        { name: 'useRuleDetailCompat', fn: compatExports.useRuleDetailCompat as ComposableFn }
      ];

      for (const impl of implementations) {
        for (const stage of ['headers', 'body']) {
          const scope = vueMod.effectScope();
          const late = createDeferred<Response>();
          const body = createDeferred<unknown>();
          let calls = 0;
          let reads = 0;
          const signals: AbortSignal[] = [];
          const state = scope.run(() =>
            impl.fn(
              vueMod.ref('A'),
              async (_url, init) => {
                signals.push(init!.signal!);
                if (++calls > 1) return Response.json({ id: 'A', title: 'Recovered' });
                if (stage === 'headers') return late.promise;
                return {
                  ok: true,
                  json: () => {
                    reads++;
                    return body.promise;
                  }
                } as unknown as Response;
              },
              30
            )
          )!;
          try {
            await new Promise((resolve) => setTimeout(resolve, 65));
            expect(reads).toBe(stage === 'body' ? 1 : 0);
            expect(signals[0]?.aborted).toBe(true);
            expect(state.errorMessage.value).toContain('超时');
            expect(state.loading.value).toBe(false);
            state.retry();
            await new Promise((resolve) => setTimeout(resolve, 0));
            expect(calls).toBe(2);
            expect(state.detail.value?.title).toBe('Recovered');
            late.resolve(Response.json({ id: 'A', title: 'Stale' }));
            body.resolve({ id: 'A', title: 'Stale' });
            await flushMicrotasks();
            expect(state.detail.value?.title).toBe('Recovered');
            expect(state.errorMessage.value).toBeNull();
          } finally {
            scope.stop();
          }
        }
        // 1. 核心复现场景：A 返回响应头并卡在 res.json() -> 切至 B -> B 完成 -> A 最终完成 json() -> 必须仍展示 B！
        const scope1 = vueMod.effectScope();
        const bodyA = createDeferred<unknown>();
        const bodyB = createDeferred<unknown>();
        const signals: Record<string, AbortSignal | undefined> = {};

        const fetchRace: FetchLike = async (input, init) => {
          const url = String(input);
          if (url.endsWith('/A')) {
            signals.A = init?.signal ?? undefined;
            return {
              ok: true,
              status: 200,
              json: () => bodyA.promise
            } as unknown as Response;
          }
          if (url.endsWith('/B')) {
            signals.B = init?.signal ?? undefined;
            return {
              ok: true,
              status: 200,
              json: () => bodyB.promise
            } as unknown as Response;
          }
          throw new Error(`Unexpected url ${url}`);
        };

        const ruleId = vueMod.ref<string | null>('A');
        const state = scope1.run(() => impl.fn(ruleId, fetchRace))!;
        await flushMicrotasks();
        expect(state.loading.value, `${impl.name}: loading during A`).toBe(true);

        // 切至 B，触发对 A 的清理（active=false & abort）
        ruleId.value = 'B';
        await flushMicrotasks();
        expect(signals.A?.aborted, `${impl.name}: A signal aborted on switch to B`).toBe(true);

        // B 率先完成
        bodyB.resolve({ id: 'B', title: 'Rule B Title' });
        await flushMicrotasks();
        expect(state.detail.value, `${impl.name}: shows B`).toEqual({
          id: 'B',
          title: 'Rule B Title'
        });
        expect(state.loading.value, `${impl.name}: loading false after B`).toBe(false);

        // 此时 A 的 res.json() 晚到完成 -> 绝对不能覆盖当前 B！
        bodyA.resolve({ id: 'A', title: 'Rule A Stale' });
        await flushMicrotasks();
        expect(state.detail.value, `${impl.name}: stale A must not overwrite B`).toEqual({
          id: 'B',
          title: 'Rule B Title'
        });
        expect(state.errorMessage.value).toBeNull();
        scope1.stop();

        // 2. A -> B -> A 乱序：第一次 A 晚到（哪怕失败或返回旧数据）不得污染第二次 A
        const scope2 = vueMod.effectScope();
        const a1 = createDeferred<unknown>();
        const b1 = createDeferred<unknown>();
        const a2 = createDeferred<unknown>();
        let aCalls = 0;

        const fetchABA: FetchLike = async (input) => {
          const url = String(input);
          if (url.endsWith('/A')) {
            aCalls += 1;
            const target = aCalls === 1 ? a1 : a2;
            return { ok: true, status: 200, json: () => target.promise } as unknown as Response;
          }
          return { ok: true, status: 200, json: () => b1.promise } as unknown as Response;
        };

        const abaId = vueMod.ref<string | null>('A');
        const abaState = scope2.run(() => impl.fn(abaId, fetchABA))!;
        await flushMicrotasks();
        abaId.value = 'B';
        await flushMicrotasks();
        abaId.value = 'A';
        await flushMicrotasks();

        a2.resolve({ id: 'A', title: 'Fresh A2' });
        await flushMicrotasks();
        expect(abaState.detail.value).toEqual({ id: 'A', title: 'Fresh A2' });

        a1.resolve({ id: 'A', title: 'Stale A1' });
        b1.reject(new Error('Stale B1 failure'));
        await flushMicrotasks();
        expect(abaState.detail.value, `${impl.name}: A->B->A keeps Fresh A2`).toEqual({
          id: 'A',
          title: 'Fresh A2'
        });
        expect(abaState.errorMessage.value).toBeNull();
        scope2.stop();

        // 3. 畸形载荷（id=false, title=47）及 ID 不匹配载荷必须被拒绝进入正常状态
        const scope3 = vueMod.effectScope();
        const malformedFetch: FetchLike = async () =>
          ({
            ok: true,
            status: 200,
            json: async () => ({ id: false, title: 47 })
          }) as unknown as Response;
        const badId = vueMod.ref<string | null>('FE-VUE-002');
        const badState = scope3.run(() => impl.fn(badId, malformedFetch))!;
        await flushMicrotasks();
        expect(badState.detail.value, `${impl.name}: malformed payload rejected`).toBeNull();
        expect(badState.errorMessage.value).toContain('响应结构无效');
        expect(badState.loading.value).toBe(false);

        // 4. 清空目标（ruleId = null）复位状态且中止在途请求
        const pendingClear = createDeferred<Response>();
        let clearSignal: AbortSignal | undefined;
        const scope4 = vueMod.effectScope();
        const clearId = vueMod.ref<string | null>('FE-VUE-001');
        const clearState = scope4.run(() =>
          impl.fn(clearId, async (_u, init) => {
            clearSignal = init?.signal ?? undefined;
            return pendingClear.promise;
          })
        )!;
        await flushMicrotasks();
        clearId.value = null;
        await flushMicrotasks();
        expect(clearSignal?.aborted).toBe(true);
        expect(clearState.detail.value).toBeNull();
        expect(clearState.loading.value).toBe(false);
        expect(clearState.errorMessage.value).toBeNull();

        // 5. 组件/effectScope 销毁中止在途请求
        const pendingDispose = createDeferred<Response>();
        let disposeSignal: AbortSignal | undefined;
        clearId.value = 'FE-VUE-002';
        await flushMicrotasks();
        const scope5 = vueMod.effectScope();
        const dispId = vueMod.ref<string | null>('FE-VUE-002');
        scope5.run(() =>
          impl.fn(dispId, async (_u, init) => {
            disposeSignal = init?.signal ?? undefined;
            return pendingDispose.promise;
          })
        );
        await flushMicrotasks();
        scope5.stop();
        expect(disposeSignal?.aborted, `${impl.name}: effectScope.stop aborts request`).toBe(true);
        scope3.stop();
        scope4.stop();
      }
    }
  );
});

describe('R4-B FE-SSR-004 extracted positive examples build cleanly on locked SvelteKit 3.5.2', () => {
  const svelteKitNodeModules = path.join(repoRoot, 'examples/svelte-kit/node_modules');
  const hasSvelteKitInstalled = fs.existsSync(
    path.join(svelteKitNodeModules, '@sveltejs/kit/package.json')
  );

  it('does not use removed $lib imports in FE-SSR-004 positive or negative code blocks', () => {
    const blocks = extractPositiveCodeBlocks('FE-SSR-004');
    expect(blocks.length).toBe(3);
    for (const block of blocks) {
      expect(block.text).not.toContain('$lib/');
    }
    const rawDetail = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'generated/explorer/rules/FE-SSR-004.json'), 'utf8')
    ) as { sections: { nonCompliantExamples: string } };
    expect(rawDetail.sections.nonCompliantExamples).not.toContain('$lib/');
  });

  it.skipIf(!hasSvelteKitInstalled)(
    'passes real svelte-check (0 errors, 0 state_referenced_locally warnings) and vite build on extracted FE-SSR-004 positive blocks',
    () => {
      const blocks = extractPositiveCodeBlocks('FE-SSR-004');
      const serverLoadBlock = blocks.find((b) => b.text.includes('PageServerLoad'));
      const contextBlock = blocks.find((b) => b.text.includes('createRuleWorkspaceContext'));
      const pageSvelteBlock = blocks.find((b) => b.lang === 'svelte');
      expect(serverLoadBlock).toBeDefined();
      expect(contextBlock).toBeDefined();
      expect(pageSvelteBlock).toBeDefined();

      const tmpBase = path.join(repoRoot, '.codex/tmp');
      fs.mkdirSync(tmpBase, { recursive: true });
      const tmpDir = fs.mkdtempSync(path.join(tmpBase, 'mfg-fe-ssr-004-'));
      tempDirs.push(tmpDir);

      // 创建独立的 tmpDir/node_modules，仅对只读包目录建立 junction，绝不共享 $app / .vite 写入目录
      const tmpNodeModules = path.join(tmpDir, 'node_modules');
      fs.mkdirSync(tmpNodeModules, { recursive: true });
      for (const entry of fs.readdirSync(svelteKitNodeModules, { withFileTypes: true })) {
        if (entry.name === '$app' || entry.name === '.vite' || entry.name === '.vite-temp') {
          continue;
        }
        const srcEntry = path.join(svelteKitNodeModules, entry.name);
        const dstEntry = path.join(tmpNodeModules, entry.name);
        if (entry.isDirectory()) {
          fs.symlinkSync(srcEntry, dstEntry, 'junction');
        }
      }
      fs.writeFileSync(
        path.join(tmpDir, 'package.json'),
        JSON.stringify(
          {
            name: 'fe-ssr-004-doc-example-check',
            private: true,
            type: 'module',
            devDependencies: {
              '@sveltejs/adapter-node': '6.0.7',
              '@sveltejs/kit': '3.5.2',
              '@sveltejs/vite-plugin-svelte': '7.3.3',
              svelte: '5.61.1',
              'svelte-check': '4.8.1',
              typescript: '6.0.3',
              vite: '8.4.3'
            }
          },
          null,
          2
        ) + '\n',
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'vite.config.ts'),
        [
          "import adapter from '@sveltejs/adapter-node';",
          "import { sveltekit } from '@sveltejs/kit/vite';",
          "import { defineConfig } from 'vite';",
          'export default defineConfig({ plugins: [sveltekit({ adapter: adapter() })] });',
          ''
        ].join('\n'),
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'tsconfig.json'),
        JSON.stringify(
          {
            extends: '$app/tsconfig',
            include: ['src', 'vite.config.ts'],
            exclude: ['src/service-worker'],
            compilerOptions: { strict: true, noUncheckedIndexedAccess: true }
          },
          null,
          2
        ) + '\n',
        'utf8'
      );
      fs.mkdirSync(path.join(tmpDir, 'src/lib/server'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'src/routes/rules'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'src/app.html'),
        '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" />%sveltekit.head%</head><body><div>%sveltekit.body%</div></body></html>\n',
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'src/app.d.ts'),
        [
          'declare global {',
          '  namespace App {',
          '    interface Locals {',
          '      session?: { tenantId: string; userId: string; displayName: string };',
          '    }',
          '  }',
          '}',
          'export {};',
          ''
        ].join('\n'),
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'src/lib/server/rules-service.ts'),
        [
          'export interface ServiceRuleRecord {',
          '  readonly id: string;',
          '  readonly title: string;',
          '  readonly level: string;',
          '}',
          'export async function listVisibleRules(input: {',
          '  readonly tenantId: string;',
          '  readonly keyword: string;',
          '}): Promise<readonly ServiceRuleRecord[]> {',
          '  void input;',
          "  return [{ id: 'FE-SSR-004', title: 'SvelteKit State Isolation', level: '强制' }];",
          '}',
          ''
        ].join('\n'),
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'src/lib/rule-workspace-context.svelte.ts'),
        `${contextBlock!.text}\n`,
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'src/routes/rules/+page.server.ts'),
        `${serverLoadBlock!.text}\n`,
        'utf8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'src/routes/rules/+page.svelte'),
        `${pageSvelteBlock!.text}\n`,
        'utf8'
      );

      const effect = extractPositiveCodeBlocks('FE-SVELTE-002').find((b) => b.lang === 'svelte');
      if (!effect) throw new Error('Missing Svelte effect example');
      fs.writeFileSync(path.join(tmpDir, 'src/lib/DetailPanel.svelte'), `${effect.text}\n`);
      const syncRes = spawnSync(
        process.execPath,
        [path.join(tmpDir, 'node_modules/@sveltejs/kit/svelte-kit.js'), 'sync'],
        { cwd: tmpDir, encoding: 'utf8' }
      );
      expect(syncRes.status, `svelte-kit sync failed:\n${syncRes.stdout}\n${syncRes.stderr}`).toBe(
        0
      );

      const checkRes = spawnSync(
        process.execPath,
        [
          path.join(tmpDir, 'node_modules/svelte-check/bin/svelte-check'),
          '--tsconfig',
          './tsconfig.json'
        ],
        { cwd: tmpDir, encoding: 'utf8' }
      );
      expect(checkRes.status, `svelte-check failed:\n${checkRes.stdout}\n${checkRes.stderr}`).toBe(
        0
      );
      expect(checkRes.stdout + checkRes.stderr).not.toContain('state_referenced_locally');
      expect(checkRes.stdout + checkRes.stderr).not.toContain('module_removed_lib');

      const buildRes = spawnSync(
        process.execPath,
        [path.join(tmpDir, 'node_modules/vite/bin/vite.js'), 'build'],
        { cwd: tmpDir, encoding: 'utf8' }
      );
      expect(buildRes.status, `vite build failed:\n${buildRes.stdout}\n${buildRes.stderr}`).toBe(0);
    },
    // svelte-check + vite build 在慢机器上超过 30s，超时只防挂死不判性能
    180_000
  );
});

describe('R4-C FE-API-002 extracted positive example & Rule Explorer loader timeout regression', () => {
  interface FeApi002Module {
    TimeoutError: new (
      timeoutMs: number,
      stage: 'headers' | 'body'
    ) => Error & {
      timeoutMs: number;
      stage: 'headers' | 'body';
    };
    fetchAndReadTextWithTimeout: (
      url: string,
      init: RequestInit,
      timeoutMs: number,
      fetchImpl?: FetchLike
    ) => Promise<{ response: Response; rawText: string }>;
    createOrderSubmitter: (
      submitUrl: string,
      options?: {
        timeoutMs?: number;
        fetchImpl?: FetchLike;
        serverIdempotencyGuaranteed?: boolean;
        intentTtlMs?: number;
      }
    ) => {
      isInFlight: () => boolean;
      submit: (
        payload: Record<string, unknown>,
        callOptions?: { idempotencyKey?: string; signal?: AbortSignal }
      ) => Promise<Record<string, unknown>>;
    };
  }

  function loadFeApi002Example(): FeApi002Module {
    const blocks = extractPositiveCodeBlocks('FE-API-002').filter((b) => b.lang === 'ts');
    expect(blocks.length).toBeGreaterThanOrEqual(1);
    return compileTsCodeBlock(blocks[0]!.text, (spec) => {
      throw new Error(`Unexpected import in FE-API-002 example: ${spec}`);
    }) as unknown as FeApi002Module;
  }

  it('distinguishes 201, 204, 422, explicit business rejection, 503, 500, disconnect, headers timeout, slow-body timeout, caller abort, duplicate block, unlock, and idempotent retry', async () => {
    const mod = loadFeApi002Example();

    // 1. 201 Created + 契约回执 -> submitted
    const okSubmitter = mod.createOrderSubmitter('https://api.example.test/orders', {
      timeoutMs: 200,
      fetchImpl: async () =>
        new Response(JSON.stringify({ accepted: true, orderId: 'ORD-2026-001' }), {
          status: 201,
          headers: { 'content-type': 'application/json' }
        })
    });
    const okRes = await okSubmitter.submit({ sku: 'A' });
    expect(okRes.status).toBe('submitted');
    expect(okRes.orderId).toBe('ORD-2026-001');
    expect(okSubmitter.isInFlight()).toBe(false);

    // 2. 204 No Content（不符合 201 + orderId 契约）-> outcome-uncertain（不得误判为成功或确定拒绝）
    const empty204 = mod.createOrderSubmitter('https://api.example.test/orders', {
      fetchImpl: async () => new Response(null, { status: 204 })
    });
    const res204 = await empty204.submit({ sku: 'A' });
    expect(res204.status).toBe('outcome-uncertain');
    expect(res204.reason).toBe('unexpected-response');
    expect(res204.httpStatus).toBe(204);
    expect(res204.safeToRetryWithSameKey).toBe(false);

    const rejection = { accepted: false, code: 'OUT_OF_STOCK', message: '库存不足' };
    const cases: Array<[number, string]> = [
      [422, 'invalid qty'],
      [201, JSON.stringify(rejection)],
      [409, '{}'],
      [409, ''],
      [422, JSON.stringify({ accepted: true, orderId: 'conflict' })],
      [422, JSON.stringify({ ...rejection, orderId: 'conflict' })],
      [201, JSON.stringify({ ...rejection, accepted: true, orderId: 'conflict' })],
      [422, JSON.stringify({ ...rejection, code: 'OTHER' })],
      [400, JSON.stringify(rejection)],
      [201, '{'],
      [201, '{}'],
      [201, ''],
      [200, JSON.stringify({ accepted: true, orderId: 'unexpected' })]
    ];
    for (const [status, body] of cases) {
      const submitter = mod.createOrderSubmitter('https://api.example.test/orders', {
        fetchImpl: async () =>
          new Response(body, { status, headers: { 'content-type': 'application/json' } })
      });
      expect(await submitter.submit({ sku: 'OOS' })).toMatchObject({
        status: 'outcome-uncertain',
        httpStatus: status,
        safeToRetryWithSameKey: false,
        message: expect.stringContaining('核实')
      });
      expect(submitter.isInFlight()).toBe(false);
    }
    const bizReject = mod.createOrderSubmitter('https://api.example.test/orders', {
      fetchImpl: async () => Response.json(rejection, { status: 422 })
    });
    expect(await bizReject.submit({ sku: 'OOS' })).toMatchObject({
      status: 'rejected',
      kind: 'business-rejected',
      httpStatus: 422,
      code: 'OUT_OF_STOCK'
    });

    // 5. 503 与其他 5xx（无服务端幂等保障时，即使传了 Idempotency-Key 头也不得误判为 rejected 或 safeToRetryWithSameKey=true）
    let calls503 = 0;
    const sub503 = mod.createOrderSubmitter('https://api.example.test/orders', {
      fetchImpl: async () => {
        calls503 += 1;
        return new Response('Service Unavailable', { status: 503 });
      }
    });
    const res503 = await sub503.submit({ sku: 'A' }, { idempotencyKey: 'idem-00000001' });
    expect(calls503).toBe(1);
    expect(res503.status).toBe('outcome-uncertain');
    expect(res503.reason).toBe('server-http');
    expect(res503.httpStatus).toBe(503);
    expect(res503.safeToRetryWithSameKey).toBe(false);

    const sub500 = mod.createOrderSubmitter('https://api.example.test/orders', {
      fetchImpl: async () => new Response('Internal Error', { status: 500 })
    });
    const res500 = await sub500.submit({ sku: 'A' });
    expect(res500.status).toBe('outcome-uncertain');
    expect(res500.httpStatus).toBe(500);

    // 6. 传输连接断开（TypeError）-> outcome-uncertain（绝不是 rejected）
    let disconnectCalls = 0;
    const subDisconnect = mod.createOrderSubmitter('https://api.example.test/orders', {
      fetchImpl: async () => {
        disconnectCalls += 1;
        throw new TypeError('Failed to fetch');
      }
    });
    const resDisconnect = await subDisconnect.submit({ sku: 'A' });
    expect(disconnectCalls).toBe(1);
    expect(resDisconnect.status).toBe('outcome-uncertain');
    expect(resDisconnect.reason).toBe('network');
    expect(resDisconnect.safeToRetryWithSameKey).toBe(false);

    // 7. 响应头超时 -> outcome-uncertain(stage='headers')
    let headerSignalAborted = false;
    const subHeaderTimeout = mod.createOrderSubmitter('https://api.example.test/orders', {
      timeoutMs: 25,
      fetchImpl: (_u, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            headerSignalAborted = true;
            reject(init.signal?.reason);
          });
        })
    });
    const resHeaderTimeout = await subHeaderTimeout.submit({ sku: 'SLOW_HEADER' });
    expect(headerSignalAborted).toBe(true);
    expect(resHeaderTimeout.status).toBe('outcome-uncertain');
    expect(resHeaderTimeout.reason).toBe('timeout');
    expect(resHeaderTimeout.stage).toBe('headers');

    // 8. 响应头很快返回，但响应体读取长时间挂起 -> 必须在 body 阶段超时中止！
    let bodyAbortFired = false;
    const subBodyTimeout = mod.createOrderSubmitter('https://api.example.test/orders', {
      timeoutMs: 30,
      fetchImpl: async (_u, init) =>
        ({
          status: 201,
          ok: true,
          headers: new Headers({ 'content-type': 'application/json' }),
          text: () =>
            new Promise<string>((_resolve, reject) => {
              init?.signal?.addEventListener('abort', () => {
                bodyAbortFired = true;
                reject(init.signal?.reason);
              });
            })
        }) as unknown as Response
    });
    const resBodyTimeout = await subBodyTimeout.submit({ sku: 'SLOW_BODY' });
    expect(bodyAbortFired).toBe(true);
    expect(resBodyTimeout.status).toBe('outcome-uncertain');
    expect(resBodyTimeout.reason).toBe('timeout');
    expect(resBodyTimeout.stage).toBe('body');

    // 9. 调用方主动取消（自定义 abort reason）-> 保留 reason 和业务不确定性
    const customReason = new Error('user-clicked-cancel');
    const userAbortCtrl = new AbortController();
    const subUserAbort = mod.createOrderSubmitter('https://api.example.test/orders', {
      timeoutMs: 500,
      fetchImpl: (_u, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        })
    });
    const abortTask = subUserAbort.submit({ sku: 'CANCEL' }, { signal: userAbortCtrl.signal });
    userAbortCtrl.abort(customReason);
    const resAbort = await abortTask;
    expect(resAbort.status).toBe('outcome-uncertain');
    expect(resAbort.cause).toBe('caller-abort');
    expect(resAbort.reason).toBe(customReason);
    expect(subUserAbort.isInFlight()).toBe(false);

    // 10. 同步防重入锁、解锁与同键真幂等受控重试及后续恢复
    const gate = createDeferred<Response>();
    const seenKeys: Array<string | null> = [];
    let attempt = 0;
    const idempotentSubmitter = mod.createOrderSubmitter('https://api.example.test/orders', {
      timeoutMs: 500,
      serverIdempotencyGuaranteed: true,
      fetchImpl: async (_u, init) => {
        attempt += 1;
        const headers = new Headers(init?.headers);
        seenKeys.push(headers.get('Idempotency-Key'));
        if (attempt === 1) {
          return gate.promise;
        }
        return new Response(JSON.stringify({ accepted: true, orderId: 'ORD-RETRY-OK' }), {
          status: 201,
          headers: { 'content-type': 'application/json' }
        });
      }
    });

    const first = idempotentSubmitter.submit({ sku: 'X' }, { idempotencyKey: 'intent-key-001' });
    const dup = await idempotentSubmitter.submit(
      { sku: 'X' },
      { idempotencyKey: 'intent-key-001' }
    );
    expect(dup.status).toBe('duplicate-blocked');
    expect(attempt).toBe(1);

    // 首次返回 503 -> 结果未确认，但因 serverIdempotencyGuaranteed=true + 合法键，允许沿用同键重试并已解锁
    gate.resolve(new Response('Busy', { status: 503 }));
    const firstRes = await first;
    expect(firstRes.status).toBe('outcome-uncertain');
    expect(firstRes.safeToRetryWithSameKey).toBe(true);
    expect(firstRes.message).toContain('先核实订单记录');
    expect(idempotentSubmitter.isInFlight()).toBe(false);

    expect(
      (await idempotentSubmitter.submit({ sku: 'Y' }, { idempotencyKey: 'intent-key-001' })).status
    ).toBe('intent-conflict');
    expect(attempt).toBe(1);
    // 受控重试复用同一幂等键 -> 成功恢复
    const retryRes = await idempotentSubmitter.submit(
      { sku: 'X' },
      { idempotencyKey: 'intent-key-001' }
    );
    expect(retryRes.status).toBe('submitted');
    expect(retryRes.orderId).toBe('ORD-RETRY-OK');
    expect(seenKeys).toEqual(['intent-key-001', 'intent-key-001']);
  });

  it.each(['response', 'disconnect'])(
    'rechecks intent expiry at the time of an uncertain %s',
    async (outcome) => {
      const clock = vi.spyOn(Date, 'now').mockReturnValue(1_000);
      try {
        const fetchImpl = vi.fn(async () => {
          clock.mockReturnValue(1_100);
          if (outcome === 'disconnect') throw new TypeError('connection lost');
          return new Response(null, { status: 503 });
        });
        const submitter = loadFeApi002Example().createOrderSubmitter(
          'https://api.example.test/orders',
          { serverIdempotencyGuaranteed: true, intentTtlMs: 100, fetchImpl }
        );
        const options = { idempotencyKey: 'intent-expiring' };
        const first = await submitter.submit({ sku: 'X' }, options);
        expect(first).toMatchObject({
          status: 'outcome-uncertain',
          safeToRetryWithSameKey: false
        });
        expect(first.message).not.toContain('沿用同一幂等键');
        await expect(submitter.submit({ sku: 'X' }, options)).resolves.toMatchObject({
          status: 'intent-conflict'
        });
        expect(fetchImpl).toHaveBeenCalledTimes(1);
        expect(submitter.isInFlight()).toBe(false);
      } finally {
        clock.mockRestore();
      }
    }
  );

  it('rejects an absent JSON body without sending or keeping the submit lock', async () => {
    const mod = loadFeApi002Example();
    const fetchImpl = vi.fn(async () =>
      Response.json({ accepted: true, orderId: 'A' }, { status: 201 })
    );
    const submitter = mod.createOrderSubmitter('https://api.example.test/orders', { fetchImpl });
    const input = { toJSON: () => undefined };
    for (const options of [{}, { idempotencyKey: 'same-intent' }]) {
      await expect(submitter.submit(input, options)).resolves.toMatchObject({
        status: 'request-error'
      });
      expect(submitter.isInFlight()).toBe(false);
      expect(fetchImpl).not.toHaveBeenCalled();
    }
    await submitter.submit({ sku: 'A' }, { idempotencyKey: 'same-intent' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('classifies cancellation triggered synchronously by payload.toJSON before dispatch', async () => {
    const mod = loadFeApi002Example();
    const ctrl = new AbortController();
    const reason = new Error('cancelled while serializing');
    let calls = 0;
    const submitter = mod.createOrderSubmitter('https://api.example.test/orders', {
      fetchImpl: async () => {
        calls += 1;
        return Response.json({ accepted: true, orderId: 'ORD-UNEXPECTED' }, { status: 201 });
      }
    });
    const payload: Record<string, unknown> = {
      sku: 'A',
      toJSON() {
        ctrl.abort(reason);
        return { sku: 'A' };
      }
    };

    const result = await submitter.submit(payload, { signal: ctrl.signal });

    expect(calls).toBe(0);
    expect(result).toMatchObject({ status: 'aborted', reason, message: '提交已在发起前取消' });
    expect(submitter.isInFlight()).toBe(false);
  });

  it.each(['before', 'headers', 'body'])(
    'preserves caller cancellation at %s against a real local write',
    async (stage) => {
      const writes: string[] = [];
      const written = createDeferred<void>();
      const reading = createDeferred<void>();
      let requests = 0;
      const server = createServer((req, res) => {
        requests++;
        let body = '';
        req.setEncoding('utf8');
        req.on('data', (chunk: string) => {
          body += chunk;
        });
        req.on('end', () => {
          writes.push(body);
          written.resolve();
          if (requests === 1 && stage === 'headers') return;
          res.writeHead(201, { 'Content-Type': 'application/json' });
          if (requests === 1 && stage === 'body') res.write('{');
          else res.end(JSON.stringify({ accepted: true, orderId: 'recovered' }));
        });
      });
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      try {
        const addr = server.address();
        if (!addr || typeof addr === 'string') throw Error('Missing local port');
        const ctrl = new AbortController();
        const reason = { stage };
        const submitter = loadFeApi002Example().createOrderSubmitter(
          `http://127.0.0.1:${addr.port}/orders`,
          {
            fetchImpl: async (url, init) => {
              const response = await fetch(url, init);
              const text = response.text.bind(response);
              response.text = () => {
                const pending = text();
                reading.resolve();
                return pending;
              };
              return response;
            }
          }
        );
        if (stage === 'before') ctrl.abort(reason);
        const pending = submitter.submit({ sku: 'A' }, { signal: ctrl.signal });
        if (stage !== 'before') {
          await written.promise;
          if (stage === 'body') await reading.promise;
          expect(writes).toEqual([JSON.stringify({ sku: 'A' })]);
          expect(submitter.isInFlight()).toBe(true);
          ctrl.abort(reason);
        }
        const result = await pending;
        expect(requests).toBe(stage === 'before' ? 0 : 1);
        expect(writes).toHaveLength(requests);
        expect(result.reason).toBe(reason);
        expect(result.status).toBe(stage === 'before' ? 'aborted' : 'outcome-uncertain');
        expect(result.message).toMatch(
          stage === 'before' ? /发起前取消/ : /停止等待.*未确认.*核实/
        );
        expect(getEventListeners(ctrl.signal, 'abort')).toHaveLength(0);
        expect(submitter.isInFlight()).toBe(false);
        expect((await submitter.submit({ sku: 'NEW' })).status).toBe('submitted');
        expect(requests).toBe(stage === 'before' ? 1 : 2);
      } finally {
        await new Promise<void>((resolve) => {
          server.close(() => resolve());
          server.closeAllConnections();
        });
      }
    }
  );

  it('enforces headers and slow-body timeouts in Rule Explorer fetchJsonChecked while preserving custom AbortSignal reason', async () => {
    // 响应头超时
    await expect(
      fetchJsonChecked(
        (_input, init) =>
          new Promise<Response>((_res, rej) => {
            init?.signal?.addEventListener('abort', () => rej(init.signal?.reason));
          }),
        'https://example.invalid/rules/FE-API-002.json',
        undefined,
        'FE-API-002',
        25
      )
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof RuleDataError && err.kind === 'network' && err.message.includes('超时')
    );

    // 响应体慢读超时
    await expect(
      fetchJsonChecked(
        async (_input, init) =>
          ({
            ok: true,
            status: 200,
            headers: new Headers({ 'content-type': 'application/json' }),
            text: () =>
              new Promise<string>((_res, rej) => {
                init?.signal?.addEventListener('abort', () => rej(init.signal?.reason));
              })
          }) as unknown as Response,
        'https://example.invalid/rules/FE-API-002.json',
        undefined,
        'FE-API-002',
        25
      )
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof RuleDataError && err.kind === 'body-read' && err.message.includes('超时')
    );

    // 调用方主动中止优先保留原始自定义 reason（不被误报为超时或网络错）
    const callerReason = new Error('caller-cancelled');
    const ctrl = new AbortController();
    const pending = fetchJsonChecked(
      (_input, init) =>
        new Promise<Response>((_res, rej) => {
          init?.signal?.addEventListener('abort', () => rej(init.signal?.reason));
        }),
      'https://example.invalid/rules/FE-API-002.json',
      { signal: ctrl.signal },
      'FE-API-002',
      500
    );
    ctrl.abort(callerReason);
    await expect(pending).rejects.toBe(callerReason);
  });
});

describe('R9-A ESLint 10.17.0 eqeqeq smart mode production config verification', () => {
  it('permits null, typeof, and same-type literal comparisons while flagging coercive loose equality specifically under ruleId "eqeqeq"', async () => {
    const eslint = new ESLint({
      cwd: repoRoot
    });

    const cases: Array<{ label: string; code: string; expectEqeqeqCount: number }> = [
      {
        label: 'null check (x == null)',
        code: 'export function checkNull(x) { return x == null; }\n',
        expectEqeqeqCount: 0
      },
      {
        label: 'typeof comparison (typeof x == "string")',
        code: 'export function checkType(x) { return typeof x == "string"; }\n',
        expectEqeqeqCount: 0
      },
      {
        label: 'typeof syntax exemption still permits coercion',
        code: `export function check(value) { return typeof value == new String('number'); }`,
        expectEqeqeqCount: 0
      },
      {
        label: 'same-type literal comparison ("a" == "b")',
        code: 'export function checkLiteral() { return "a" == "b"; }\n',
        expectEqeqeqCount: 0
      },
      {
        label: 'coercive variable comparison (statusCode == 0)',
        code: 'export function checkCoercive(statusCode) { return statusCode == 0; }\n',
        expectEqeqeqCount: 1
      }
    ];

    for (const tc of cases) {
      const [result] = await eslint.lintText(tc.code, {
        filePath: path.join(repoRoot, 'scripts/generate.mjs')
      });
      expect(result?.messages.map((m) => m.ruleId)).toEqual(tc.expectEqeqeqCount ? ['eqeqeq'] : []);
      const eqMessages = (result?.messages ?? []).filter((m) => m.ruleId === 'eqeqeq');
      expect(
        eqMessages,
        `${tc.label} expected ${tc.expectEqeqeqCount} eqeqeq diagnostic(s), got: ${JSON.stringify(eqMessages)}`
      ).toHaveLength(tc.expectEqeqeqCount);
    }
  });
});

describe('FE-API-009 offline queue example', () => {
  const block = extractPositiveCodeBlocks('FE-API-009').find((b) =>
    b.text.includes('async function flushOutbox')
  );
  if (!block) throw new Error('Missing FE-API-009 outbox example');
  const { flushOutbox } = compileTsCodeBlock(block.text + '\nexport { flushOutbox };', () => {
    throw new Error('Unexpected outbox import');
  }) as { flushOutbox: (deps: ReturnType<typeof makeQueue>) => Promise<unknown> };

  function makeQueue(maxAttempts: number) {
    const entries = [
      { opId: 'first', aggregateId: 'doc', ownerId: 'a', seq: 1, attempts: 0, state: 'queued' }
    ];
    type Entry = (typeof entries)[number];
    const stored: Entry[] = [];
    return {
      entries,
      stored,
      maxAttempts,
      currentOwnerId: 'a',
      loadQueued: vi.fn(async () => structuredClone(entries)),
      save: vi.fn(async (entry: Entry) => {
        stored.push({ ...entry });
      }),
      remove: vi.fn(async (opId: string) => void opId),
      send: vi.fn(async (entry: Entry) => ({
        kind: entry.attempts > 0 ? 'transient' : 'unexpected'
      })),
      reconcile: vi.fn(async (opId: string) => (opId === 'first' ? 'applied' : 'undecided'))
    };
  }

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rejects an invalid attempt limit %s before loading or sending',
    async (limit) => {
      const deps = makeQueue(limit);
      await expect(flushOutbox(deps)).rejects.toThrow(RangeError);
      expect(deps.loadQueued).not.toHaveBeenCalled();
      expect(deps.send).not.toHaveBeenCalled();
    }
  );

  it.each([
    [1, 'failed', 'partial'],
    [2, 'queued', 'retry-later']
  ] as const)('distinguishes exhaustion from retry with limit %i', async (limit, state, status) => {
    const deps = makeQueue(limit);
    await expect(flushOutbox(deps)).resolves.toEqual({ status, remaining: 1 });
    expect(deps.stored.map((e) => [e.state, e.attempts])).toEqual([
      ['sending', 1],
      [state, 1]
    ]);
    expect(deps.send).toHaveBeenCalledTimes(1);
    expect(deps.remove).not.toHaveBeenCalled();
  });

  it('resumes after sign-in without spending the last attempt on an auth pause', async () => {
    const deps = makeQueue(1);
    deps.entries.push({ ...deps.entries[0]!, opId: 'second', seq: 2, aggregateId: 'another' });
    deps.send
      .mockResolvedValueOnce({ kind: 'auth-expired' })
      .mockResolvedValue({ kind: 'confirmed' });
    await expect(flushOutbox(deps)).resolves.toEqual({ status: 'paused-auth', remaining: 2 });
    expect(deps.send).toHaveBeenCalledTimes(1);
    expect(deps.remove).not.toHaveBeenCalled();
    const paused = deps.stored.at(-1)!;
    expect(paused).toMatchObject({ opId: 'first', state: 'queued', attempts: 0 });
    deps.entries[0] = { ...paused };
    await expect(flushOutbox(deps)).resolves.toEqual({ status: 'drained', remaining: 0 });
    expect(deps.send.mock.calls.map(([entry]) => entry.opId)).toEqual(['first', 'first', 'second']);
    expect(deps.remove.mock.calls).toEqual([['first'], ['second']]);
  });

  it('reconciles a lost receipt, keeps order and skips entries owned by another account', async () => {
    const deps = makeQueue(2);
    const first = deps.entries[0]!;
    first.state = 'sending';
    deps.entries.unshift(
      { ...first, opId: 'other', seq: 3, ownerId: 'b', aggregateId: 'private' },
      { ...first, opId: 'second', seq: 2, state: 'queued' }
    );
    deps.send.mockResolvedValue({ kind: 'confirmed' });
    await expect(flushOutbox(deps)).resolves.toEqual({ status: 'partial', remaining: 1 });
    expect(deps.reconcile.mock.calls).toEqual([['first']]);
    expect(deps.remove.mock.calls).toEqual([['first'], ['second']]);
    expect(deps.send.mock.calls.map(([entry]) => entry.opId)).toEqual(['second']);
    expect(deps.stored.map((e) => [e.opId, e.state])).toEqual([
      ['first', 'unknown'],
      ['second', 'sending']
    ]);
  });
});
